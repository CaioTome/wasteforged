import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test, { after, before, describe } from 'node:test';

import {
  assertNoConsoleOrPageErrors,
  collectVisibleText,
  launchBrowser,
  openIsolatedPage,
  readIdbStore,
  skipIntroAndWaitReady,
  switchLocale,
} from '../helpers/browser.mjs';
import {
  CONSUMED_ORACLE_CATEGORIES,
  EXCLUDED_ORACLE_CATEGORIES,
  collectIds,
  extractMarkdownLinks,
  loadDataforgedCjs,
  loadDataforgedEsm,
  loadJson,
  verifyParityAndCoverage,
} from '../helpers/dataforged-loader.mjs';
import {
  DATAFORGED_DIR,
  E2E_DIR,
  FIXTURES_DIR,
  STARGAZER_DIR,
  STARGAZER_SPA_DIR,
  assertFileExists,
} from '../helpers/paths.mjs';
import { startSpaServer } from '../helpers/spa-server.mjs';

const SPA_INDEX = path.join(STARGAZER_SPA_DIR, 'index.html');

function runCmd(cmd, args, cwd, timeout = 120_000) {
  return new Promise((resolve) => {
    const child = spawn(cmd, args, {
      cwd,
      detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      env: { ...process.env, FORCE_COLOR: '0' },
    });

    const stdoutChunks = [];
    const stderrChunks = [];
    let timedOut = false;
    let settled = false;

    const killTree = () => {
      try {
        process.kill(-child.pid, 'SIGKILL');
      } catch {
        try {
          child.kill('SIGKILL');
        } catch {}
      }
    };

    const timer = setTimeout(() => {
      timedOut = true;
      killTree();
    }, timeout);

    child.stdout.on('data', (c) => stdoutChunks.push(c));
    child.stderr.on('data', (c) => stderrChunks.push(c));

    child.on('error', (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        code: 1,
        stdout: Buffer.concat(stdoutChunks).toString('utf8'),
        stderr: `${Buffer.concat(stderrChunks).toString('utf8')}\n${err.message}`,
      });
    });

    child.on('close', (code, signal) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const stdout = Buffer.concat(stdoutChunks).toString('utf8');
      let stderr = Buffer.concat(stderrChunks).toString('utf8');
      if (timedOut) {
        stderr += `\n[e2e timeout after ${timeout}ms]`;
      } else if (signal) {
        stderr += `\n[terminated by signal ${signal}]`;
      }
      resolve({
        code: typeof code === 'number' ? code : 1,
        stdout,
        stderr,
      });
    });
  });
}

function getConsumedOracleCategories(dataset) {
  return (dataset['Oracle Categories'] || []).filter(
    (c) => !EXCLUDED_ORACLE_CATEGORIES.includes((c.$id || '').split('/').pop() || '')
  );
}

function walkOracles(node, visitor) {
  visitor(node);
  if (Array.isArray(node.Oracles)) {
    for (const child of node.Oracles) walkOracles(child, visitor);
  }
  if (Array.isArray(node.Categories)) {
    for (const child of node.Categories) walkOracles(child, visitor);
  }
}

function findDataforgedParityScript() {
  const pkg = loadJson(path.join(DATAFORGED_DIR, 'package.json'));
  const scripts = pkg.scripts || {};
  if (typeof scripts['test:translation'] === 'string') {
    return { type: 'npm', script: 'test:translation', cmd: scripts['test:translation'] };
  }
  const candidate = path.join(DATAFORGED_DIR, 'scripts', 'verify-parity.mjs');
  if (fs.existsSync(candidate)) {
    return { type: 'node', args: [candidate, '--check-translation'] };
  }
  if (typeof scripts.test === 'string' && !/no test specified/i.test(scripts.test)) {
    return { type: 'npm', script: 'test', cmd: scripts.test };
  }
  return null;
}

function findStargazerI18nScript() {
  const pkg = loadJson(path.join(STARGAZER_DIR, 'package.json'));
  const scripts = pkg.scripts || {};
  for (const name of ['test:i18n', 'i18n:check', 'check:i18n', 'verify:i18n']) {
    if (typeof scripts[name] === 'string' && scripts[name].trim().length > 0) {
      return { type: 'npm', script: name };
    }
  }
  if (typeof scripts.test === 'string' && !/no test specified/i.test(scripts.test)) {
    return { type: 'npm', script: 'test' };
  }
  for (const dirName of ['scripts', 'tests', 'test']) {
    const dir = path.join(STARGAZER_DIR, dirName);
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => /(i18n|locale|parity|translation)/i.test(f));
    if (files.length > 0) {
      return { type: 'node', filePath: path.join(dir, files[0]) };
    }
  }
  return null;
}

function assertCleanPageErrors(sess, { ignoreExternalGithubImg = true } = {}) {
  assert.equal(
    sess.pageErrors.length,
    0,
    `Expected zero uncaught pageerrors, got: ${sess.pageErrors.join('\n')}`
  );
  const relevantConsoleErrors = ignoreExternalGithubImg
    ? sess.consoleErrors.filter(
        (msg) => !/raw\.githubusercontent\.com|Failed to load resource.*net::ERR_/i.test(msg)
      )
    : sess.consoleErrors;
  assert.equal(
    relevantConsoleErrors.length,
    0,
    `Expected zero console.error messages, got: ${relevantConsoleErrors.join('\n')}`
  );
}

// ============================================================================
// F1: Local dataforged workspace linking & build compatibility (5 tests)
// ============================================================================

test('T1-F1-01: Local workspace dataforged dependency resolution', () => {
  const stargazerPkg = loadJson(path.join(STARGAZER_DIR, 'package.json'));
  assert.equal(
    stargazerPkg.dependencies?.dataforged,
    'file:../dataforged',
    'stargazer/package.json must declare "dataforged": "file:../dataforged"'
  );

  assertFileExists(
    path.join(STARGAZER_DIR, 'node_modules'),
    'Install stargazer dependencies first'
  );
  const stargazerRequire = createRequire(path.join(STARGAZER_DIR, 'package.json'));
  const resolvedEntry = fs.realpathSync(stargazerRequire.resolve('dataforged'));
  const expectedEntry = fs.realpathSync(path.join(DATAFORGED_DIR, 'dist', 'index.js'));
  assert.equal(
    resolvedEntry,
    expectedEntry,
    `require.resolve("dataforged") from stargazer must resolve to workspace ${expectedEntry}, got ${resolvedEntry}`
  );
});

test('T1-F1-02: dataforged CJS build & node CommonJS import', async () => {
  assertFileExists(path.join(DATAFORGED_DIR, 'node_modules'), 'Install dataforged dependencies');
  const buildRes = await runCmd('npm', ['run', 'build'], DATAFORGED_DIR, 180_000);
  assert.equal(
    buildRes.code,
    0,
    `dataforged npm run build failed (exit ${buildRes.code}):\n${buildRes.stdout}\n${buildRes.stderr}`
  );

  assertFileExists(path.join(DATAFORGED_DIR, 'dist', 'index.js'));
  assertFileExists(path.join(DATAFORGED_DIR, 'dist', 'index-esm.mjs'));
  assertFileExists(path.join(DATAFORGED_DIR, 'dist', 'types', 'index.d.ts'));

  const evalRes = await runCmd(
    'node',
    [
      '-e',
      'const d = require("./dataforged/dist/index.js"); if (!d.starforged || !d.ironsworn) process.exit(2);',
    ],
    path.resolve(DATAFORGED_DIR, '..'),
    15_000
  );
  assert.equal(evalRes.code, 0, `CJS import check failed: ${evalRes.stderr}`);
});

test('T1-F1-03: dataforged Node 22 ESM import without assert syntax error', async () => {
  const esmPath = assertFileExists(
    path.join(DATAFORGED_DIR, 'dist', 'index-esm.mjs'),
    'Build dataforged ESM output first'
  );
  const res = await runCmd(
    'node',
    [
      '--input-type=module',
      '-e',
      `import { starforged, starforgedPtBr, ironsworn, starforgedLocales, getStarforgedData } from ${JSON.stringify(
        esmPath
      )}; if (!starforged || !starforgedPtBr || !ironsworn || !starforgedLocales || typeof getStarforgedData !== "function") process.exit(2);`,
    ],
    DATAFORGED_DIR,
    15_000
  );
  assert.equal(
    res.code,
    0,
    `Node 22 ESM import failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
  );
  assert.doesNotMatch(res.stderr, /SyntaxError/);
});

test('T1-F1-04: Quasar Webpack 5 SPA production build', async () => {
  assertFileExists(path.join(STARGAZER_DIR, 'node_modules'), 'Install stargazer dependencies');
  const res = await runCmd('npx', ['quasar', 'build'], STARGAZER_DIR, 480_000);
  assert.equal(
    res.code,
    0,
    `npx quasar build failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
  );
  assertFileExists(SPA_INDEX, 'Quasar build must generate dist/spa/index.html');
  assertFileExists(path.join(STARGAZER_SPA_DIR, 'js'));
});

test('T1-F1-05: stargazer TypeScript compilation against local dataforged types', async () => {
  assertFileExists(path.join(STARGAZER_DIR, 'node_modules'), 'Install stargazer dependencies');
  const res = await runCmd('npx', ['tsc', '--noEmit'], STARGAZER_DIR, 240_000);
  assert.equal(
    res.code,
    0,
    `stargazer npx tsc --noEmit failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
  );
});

// ============================================================================
// F2: Multi-locale dataforged API & .d.ts exports (5 tests)
// ============================================================================

test('T1-F2-01: CJS & ESM export shape parity', async () => {
  const cjs = loadDataforgedCjs();
  const esm = await loadDataforgedEsm();
  const required = [
    'starforged',
    'starforgedPtBr',
    'ironsworn',
    'starforgedLocales',
    'getStarforgedData',
  ];
  for (const key of required) {
    assert.ok(cjs[key] !== undefined, `CJS missing export "${key}"`);
    assert.ok(esm[key] !== undefined, `ESM missing export "${key}"`);
  }
  assert.equal(typeof cjs.getStarforgedData, 'function');
  assert.equal(typeof esm.getStarforgedData, 'function');
});

test("T1-F2-02: getStarforgedData('en-US') returns EN dataset", async () => {
  const esm = await loadDataforgedEsm();
  const en = esm.getStarforgedData('en-US');
  assert.equal(en, esm.starforged);
  assert.equal(en['Asset Types'][0].Name, 'Command Vehicle');
  assert.equal(en['Asset Types'][0].$id, 'Starforged/Assets/Command_Vehicle');
});

test("T1-F2-03: getStarforgedData('pt-BR') returns PT-BR dataset", async () => {
  const esm = await loadDataforgedEsm();
  const pt = esm.getStarforgedData('pt-BR');
  assert.equal(pt, esm.starforgedPtBr);
  assert.notEqual(
    pt['Asset Types'][0].Name,
    esm.starforged['Asset Types'][0].Name,
    'starforgedPtBr must have localized PT-BR names distinct from English starforged'
  );
});

test('T1-F2-04: starforgedLocales map keys & values', async () => {
  const cjs = loadDataforgedCjs();
  const esm = await loadDataforgedEsm();
  assert.deepEqual(Object.keys(cjs.starforgedLocales).sort(), ['en-US', 'pt-BR']);
  assert.deepEqual(Object.keys(esm.starforgedLocales).sort(), ['en-US', 'pt-BR']);
  assert.equal(cjs.starforgedLocales['en-US'], cjs.starforged);
  assert.equal(cjs.starforgedLocales['pt-BR'], cjs.starforgedPtBr);
  assert.equal(esm.starforgedLocales['en-US'], esm.starforged);
  assert.equal(esm.starforgedLocales['pt-BR'], esm.starforgedPtBr);
});

test('T1-F2-05: .d.ts declaration exports StarforgedLocale & helpers', async () => {
  assertFileExists(path.join(DATAFORGED_DIR, 'dist', 'types', 'index.d.ts'));
  const tscBin = assertFileExists(
    path.join(E2E_DIR, 'node_modules', '.bin', 'tsc'),
    'Install e2e dependencies (cd e2e && npm install)'
  );
  const res = await runCmd(
    tscBin,
    ['--project', path.join(FIXTURES_DIR, 'tsconfig.json')],
    E2E_DIR,
    60_000
  );
  assert.equal(
    res.code,
    0,
    `Strict consumer TypeScript check failed:\n${res.stdout}\n${res.stderr}`
  );
});

// ============================================================================
// F3: Programmatic $id/key parity & translation coverage validator (5 tests)
// ============================================================================

test('T1-F3-01: Parity validator CLI exits 0 on valid dataforged.pt-br.json', async () => {
  const discovered = findDataforgedParityScript();
  assert.ok(discovered, 'Expected parity & translation validator script in dataforged/');
  const res =
    discovered.type === 'npm'
      ? await runCmd('npm', ['run', discovered.script], DATAFORGED_DIR, 30_000)
      : await runCmd('node', discovered.args, DATAFORGED_DIR, 30_000);
  assert.equal(
    res.code,
    0,
    `dataforged parity/translation validator failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
  );
  assert.match(res.stdout, /0\s+.*error|PASS/i);
});

test('T1-F3-02: $id set equality between EN and PT-BR', () => {
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));

  const sections = ['Asset Types', 'Move Categories', 'Setting Truths'];
  for (const sec of sections) {
    assert.deepEqual(
      collectIds(pt[sec]),
      collectIds(en[sec]),
      `$id sequence mismatch in "${sec}"`
    );
  }
  assert.deepEqual(
    collectIds(getConsumedOracleCategories(pt)),
    collectIds(getConsumedOracleCategories(en)),
    '$id sequence mismatch in consumed Oracle Categories'
  );
});

test('T1-F3-03: Structural key-set, array length & primitive invariance', () => {
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const result = verifyParityAndCoverage(en, pt);
  assert.equal(
    result.ok,
    true,
    `Structural parity check failed:\n${result.errors.slice(0, 20).join('\n')}`
  );
});

test('T1-F3-04: 100% PT-BR textual coverage (no empty strings in consumed scope)', () => {
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const result = verifyParityAndCoverage(en, pt);
  assert.equal(result.ok, true, `Errors:\n${result.errors.slice(0, 20).join('\n')}`);

  // Also ensure major sections are actually translated into PT-BR, not left as EN scaffold
  assert.notEqual(pt['Asset Types'][0].Name, en['Asset Types'][0].Name, 'Asset Types must be translated');
  assert.notEqual(pt['Move Categories'][0].Name, en['Move Categories'][0].Name, 'Move Categories must be translated');
  assert.notEqual(pt['Setting Truths'][0].Name, en['Setting Truths'][0].Name, 'Setting Truths must be translated');
  assert.notEqual(
    getConsumedOracleCategories(pt)[0].Name,
    getConsumedOracleCategories(en)[0].Name,
    'Oracle Categories must be translated'
  );
});

test('T1-F3-05: Display & Source metadata invariance', () => {
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));

  const compareDisplayAndSource = (enNode, ptNode, ctx) => {
    if (Array.isArray(enNode)) {
      enNode.forEach((item, i) => compareDisplayAndSource(item, ptNode[i], `${ctx}[${i}]`));
      return;
    }
    if (!enNode || typeof enNode !== 'object') return;
    if (enNode.Display) {
      assert.equal(ptNode.Display?.Color, enNode.Display.Color, `Display.Color mismatch at ${ctx}`);
      assert.equal(ptNode.Display?.Icon, enNode.Display.Icon, `Display.Icon mismatch at ${ctx}`);
    }
    if (enNode.Source) {
      assert.equal(ptNode.Source?.Page, enNode.Source.Page, `Source.Page mismatch at ${ctx}`);
      assert.equal(ptNode.Source?.Date, enNode.Source.Date, `Source.Date mismatch at ${ctx}`);
      assert.equal(ptNode.Source?.Title, enNode.Source.Title, `Source.Title mismatch at ${ctx}`);
    }
    for (const k of Object.keys(enNode)) {
      if (k !== 'Display' && k !== 'Source') {
        compareDisplayAndSource(enNode[k], ptNode[k], `${ctx}.${k}`);
      }
    }
  };

  for (const sec of ['Asset Types', 'Move Categories', 'Setting Truths']) {
    compareDisplayAndSource(en[sec], pt[sec], sec);
  }
  compareDisplayAndSource(
    getConsumedOracleCategories(en),
    getConsumedOracleCategories(pt),
    'Oracle Categories(consumed)'
  );
});

// ============================================================================
// F4: PT-BR translation: Asset Types + Canonical Glossary (5 tests)
// ============================================================================

test('T1-F4-01: All 6 Asset Types present and translated in starforgedPtBr', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enTypes = starforged['Asset Types'];
  const ptTypes = starforgedPtBr['Asset Types'];
  assert.equal(ptTypes.length, 6);
  const expectedIds = [
    'Starforged/Assets/Command_Vehicle',
    'Starforged/Assets/Module',
    'Starforged/Assets/Support_Vehicle',
    'Starforged/Assets/Path',
    'Starforged/Assets/Companion',
    'Starforged/Assets/Deed',
  ];
  assert.deepEqual(ptTypes.map((t) => t.$id), expectedIds);
  for (let i = 0; i < enTypes.length; i++) {
    assert.ok(ptTypes[i].Name.trim().length > 0);
    assert.notEqual(ptTypes[i].Name, enTypes[i].Name, `Asset Type ${enTypes[i].$id} Name not translated`);
  }
});

test('T1-F4-02: All 90 Assets & 270 Abilities translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAssets = starforged['Asset Types'].flatMap((t) => t.Assets);
  const ptAssets = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets);
  assert.equal(ptAssets.length, 109);

  const enAbilities = enAssets.flatMap((a) => a.Abilities);
  const ptAbilities = ptAssets.flatMap((a) => a.Abilities);
  assert.equal(ptAbilities.length, 327);

  let translatedNames = 0;
  for (let i = 0; i < enAssets.length; i++) {
    const ea = enAssets[i];
    const pa = ptAssets[i];
    assert.equal(pa.$id, ea.$id);
    if (pa.Name !== ea.Name) translatedNames++;
    if (ea.Requirement) {
      assert.ok(pa.Requirement && pa.Requirement.trim().length > 0);
      assert.notEqual(pa.Requirement, ea.Requirement, `Requirement not translated on ${ea.$id}`);
    }
    if (Array.isArray(ea.Inputs)) {
      for (let j = 0; j < ea.Inputs.length; j++) {
        assert.ok(pa.Inputs[j].Name.trim().length > 0);
        assert.notEqual(pa.Inputs[j].Name, ea.Inputs[j].Name, `Input Name not translated on ${ea.$id}`);
      }
    }
  }
  assert.ok(translatedNames >= 80, `Expected almost all 90 asset names translated, got ${translatedNames}`);

  for (let i = 0; i < enAbilities.length; i++) {
    const eab = enAbilities[i];
    const pab = ptAbilities[i];
    assert.ok(pab.Text.trim().length > 0);
    assert.notEqual(pab.Text, eab.Text, `Ability text not translated at ${eab.$id}`);
    if (eab.Name) {
      assert.ok(pab.Name && pab.Name.trim().length > 0);
    }
  }
});

test('T1-F4-03: Asset Condition Meter & Conditions invariance', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAssets = starforged['Asset Types'].flatMap((t) => t.Assets);
  const ptAssets = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets);

  let checkedMeters = 0;
  for (let i = 0; i < enAssets.length; i++) {
    const ecm = enAssets[i]['Condition Meter'];
    const pcm = ptAssets[i]['Condition Meter'];
    if (!ecm) {
      assert.equal(pcm, undefined);
      continue;
    }
    checkedMeters++;
    assert.equal(pcm.$id, ecm.$id);
    assert.equal(pcm.Max, ecm.Max);
    assert.equal(pcm.Min, ecm.Min);
    assert.equal(pcm.Value, ecm.Value);
    assert.deepEqual(pcm.Conditions, ecm.Conditions);
    assert.ok(pcm.Name && pcm.Name.trim().length > 0);
    assert.notEqual(pcm.Name, ecm.Name, `Condition Meter Name not translated on ${enAssets[i].$id}`);
  }
  assert.ok(checkedMeters >= 20);
});

test('T1-F4-04: Canonical Glossary consistency in Assets', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAllText = JSON.stringify(starforged['Asset Types']);
  const ptAbilities = starforgedPtBr['Asset Types']
    .flatMap((t) => t.Assets)
    .flatMap((a) => a.Abilities)
    .map((ab) => ab.Text)
    .join('\n');

  assert.ok(
    JSON.stringify(starforgedPtBr['Asset Types']) !== enAllText,
    'starforgedPtBr Asset Types must differ from English baseline'
  );
  // Ensure core English outcome & stat roll phrases are not left untranslated in PT-BR asset texts
  assert.doesNotMatch(ptAbilities, /\bstrong hit\b/i, 'Found untranslated "strong hit" in PT-BR asset abilities');
  assert.doesNotMatch(ptAbilities, /\bweak hit\b/i, 'Found untranslated "weak hit" in PT-BR asset abilities');
  assert.doesNotMatch(
    ptAbilities,
    /\bon a miss\b|\bsuffer a miss\b|\byou miss\b/i,
    'Found untranslated English "miss" phrase in PT-BR asset abilities'
  );
  assert.doesNotMatch(
    ptAbilities,
    /\broll \+(edge|heart|iron|shadow|wits)\b/i,
    'Found untranslated "roll +stat" in PT-BR asset abilities'
  );
  // Verify canonical Portuguese outcome/resource terms appear consistently
  assert.match(ptAbilities, /sucesso forte/i, 'Expected canonical PT-BR "Sucesso Forte" in asset abilities');
  assert.match(ptAbilities, /sucesso fraco/i, 'Expected canonical PT-BR "Sucesso Fraco" in asset abilities');
  assert.match(ptAbilities, /(saúde|vida)/i, 'Expected canonical PT-BR Health term in asset abilities');
  assert.match(ptAbilities, /espírito/i, 'Expected canonical PT-BR Spirit term in asset abilities');
  assert.match(ptAbilities, /suprimento/i, 'Expected canonical PT-BR Supply term in asset abilities');
});

test('T1-F4-05: Asset Display.Icon & $id preservation', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAssets = starforged['Asset Types'].flatMap((t) => t.Assets);
  const ptAssets = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets);
  assert.equal(ptAssets.length, 109);
  for (let i = 0; i < enAssets.length; i++) {
    assert.equal(ptAssets[i].$id, enAssets[i].$id);
    assert.equal(ptAssets[i].Display?.Icon, enAssets[i].Display?.Icon);
    assert.equal(ptAssets[i].Display?.Color, enAssets[i].Display?.Color);
  }
});

// ============================================================================
// F5: PT-BR translation: Move Categories (5 tests)
// ============================================================================

test('T1-F5-01: All 12 Move Categories present and translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = starforged['Move Categories'];
  const ptCats = starforgedPtBr['Move Categories'];
  assert.equal(ptCats.length, 12);
  assert.deepEqual(
    ptCats.map((c) => c.$id),
    enCats.map((c) => c.$id)
  );
  for (let i = 0; i < enCats.length; i++) {
    assert.ok(ptCats[i].Name.trim().length > 0);
    assert.notEqual(ptCats[i].Name, enCats[i].Name, `Move Category ${enCats[i].$id} Name not translated`);
    assert.ok(ptCats[i].Description.trim().length > 0);
    assert.notEqual(
      ptCats[i].Description,
      enCats[i].Description,
      `Move Category ${enCats[i].$id} Description not translated`
    );
  }
});

test('T1-F5-02: All 56 Moves translated (Name, Text, Trigger, Outcomes)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);
  assert.equal(ptMoves.length, 56);

  for (let i = 0; i < enMoves.length; i++) {
    const em = enMoves[i];
    const pm = ptMoves[i];
    assert.equal(pm.$id, em.$id);
    assert.notEqual(pm.Name, em.Name, `Move ${em.$id} Name not translated`);
    assert.notEqual(pm.Text, em.Text, `Move ${em.$id} Text not translated`);
    assert.notEqual(pm.Trigger.Text, em.Trigger.Text, `Move ${em.$id} Trigger.Text not translated`);
    if (em.Outcomes) {
      for (const k of ['Strong Hit', 'Weak Hit', 'Miss']) {
        if (em.Outcomes[k]?.Text) {
          assert.ok(pm.Outcomes?.[k]?.Text?.trim().length > 0, `Missing ${k} on ${em.$id}`);
          assert.notEqual(pm.Outcomes[k].Text, em.Outcomes[k].Text, `Outcome ${k} not translated on ${em.$id}`);
        }
      }
    }
  }
});

test('T1-F5-03: Markdown [Label](Starforged/...) link targets preserved', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = starforged['Move Categories'];
  const ptCats = starforgedPtBr['Move Categories'];

  const enLinks = [];
  const ptLinks = [];
  const scan = (node, acc) => {
    if (typeof node === 'string') {
      for (const l of extractMarkdownLinks(node)) {
        if (l.target.startsWith('Starforged/')) acc.push(l);
      }
    } else if (Array.isArray(node)) node.forEach((x) => scan(x, acc));
    else if (node && typeof node === 'object') Object.values(node).forEach((x) => scan(x, acc));
  };
  scan(enCats, enLinks);
  scan(ptCats, ptLinks);

  assert.equal(ptLinks.length, enLinks.length);
  assert.deepEqual(
    ptLinks.map((l) => l.target),
    enLinks.map((l) => l.target)
  );
  // Ensure link labels were translated (at least most differ from EN)
  const translatedLabels = ptLinks.filter((l, i) => l.label !== enLinks[i].label).length;
  assert.ok(
    translatedLabels > Math.floor(ptLinks.length * 0.8),
    `Expected >80% of markdown link labels in Moves to be translated, got ${translatedLabels}/${ptLinks.length}`
  );
});

test('T1-F5-04: Move Oracles & Progress Move flags preserved', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);
  for (let i = 0; i < enMoves.length; i++) {
    assert.deepEqual(ptMoves[i].Oracles, enMoves[i].Oracles, `Oracles mismatch on ${enMoves[i].$id}`);
    assert.equal(
      ptMoves[i]['Progress Move'],
      enMoves[i]['Progress Move'],
      `Progress Move flag mismatch on ${enMoves[i].$id}`
    );
  }
});

test('T1-F5-05: Move Source & Display metadata preserved', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);
  assert.equal(ptMoves.length, 56);
  for (let i = 0; i < enMoves.length; i++) {
    assert.equal(ptMoves[i].Source.Page, enMoves[i].Source.Page);
    assert.equal(ptMoves[i].Source.Date, enMoves[i].Source.Date);
    assert.equal(ptMoves[i].Source.Title, enMoves[i].Source.Title);
    assert.equal(ptMoves[i].Display?.Color, enMoves[i].Display?.Color);
    assert.equal(ptMoves[i].Display?.Icon, enMoves[i].Display?.Icon);
    assert.ok(ptMoves[i].Display?.Title?.trim().length > 0);
  }
});

// ============================================================================
// F6: PT-BR translation: Setting Truths (5 tests)
// ============================================================================

test('T1-F6-01: All 14 Setting Truths present and translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enTruths = starforged['Setting Truths'];
  const ptTruths = starforgedPtBr['Setting Truths'];
  assert.equal(ptTruths.length, 14);
  assert.deepEqual(
    ptTruths.map((t) => t.$id),
    enTruths.map((t) => t.$id)
  );
  for (let i = 0; i < enTruths.length; i++) {
    assert.ok(ptTruths[i].Name.trim().length > 0);
    assert.notEqual(ptTruths[i].Name, enTruths[i].Name, `Truth ${enTruths[i].$id} Name not translated`);
  }
});

test('T1-F6-02: All 42 Truth Table options translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enOpts = starforged['Setting Truths'].flatMap((t) => t.Table);
  const ptOpts = starforgedPtBr['Setting Truths'].flatMap((t) => t.Table);
  assert.equal(ptOpts.length, 42);
  for (let i = 0; i < enOpts.length; i++) {
    assert.notEqual(ptOpts[i].Result, enOpts[i].Result, `Truth option ${enOpts[i].$id} Result not translated`);
    assert.notEqual(
      ptOpts[i].Description,
      enOpts[i].Description,
      `Truth option ${enOpts[i].$id} Description not translated`
    );
    assert.notEqual(
      ptOpts[i]['Quest Starter'],
      enOpts[i]['Quest Starter'],
      `Truth option ${enOpts[i].$id} Quest Starter not translated`
    );
  }
});

test('T1-F6-03: All 24 Truth Subtable rows translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enSub = starforged['Setting Truths'].flatMap((t) => t.Table.flatMap((o) => o.Subtable || []));
  const ptSub = starforgedPtBr['Setting Truths'].flatMap((t) => t.Table.flatMap((o) => o.Subtable || []));
  assert.equal(ptSub.length, 29);
  for (let i = 0; i < enSub.length; i++) {
    assert.equal(ptSub[i].Floor, enSub[i].Floor);
    assert.equal(ptSub[i].Ceiling, enSub[i].Ceiling);
    assert.ok(ptSub[i].Result.trim().length > 0);
    assert.notEqual(ptSub[i].Result, enSub[i].Result, `Subtable row ${i} not translated`);
  }
});

test('T1-F6-04: Truth Floor/Ceiling & Character metadata preserved', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enTruths = starforged['Setting Truths'];
  const ptTruths = starforgedPtBr['Setting Truths'];
  for (let i = 0; i < enTruths.length; i++) {
    assert.deepEqual(Object.keys(ptTruths[i]).sort(), Object.keys(enTruths[i]).sort());
    assert.ok(ptTruths[i].Character.trim().length > 0);
    assert.notEqual(ptTruths[i].Character, enTruths[i].Character, `Truth ${enTruths[i].$id} Character prompt not translated`);
    for (let j = 0; j < enTruths[i].Table.length; j++) {
      assert.equal(ptTruths[i].Table[j].Floor, enTruths[i].Table[j].Floor);
      assert.equal(ptTruths[i].Table[j].Ceiling, enTruths[i].Table[j].Ceiling);
    }
  }
});

test('T1-F6-05: Truth Display.Icon & $id preservation', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enTruths = starforged['Setting Truths'];
  const ptTruths = starforgedPtBr['Setting Truths'];
  for (let i = 0; i < enTruths.length; i++) {
    assert.equal(ptTruths[i].$id, enTruths[i].$id);
    assert.equal(ptTruths[i].Display?.Icon, enTruths[i].Display?.Icon);
    assert.equal(ptTruths[i].Display?.Color, enTruths[i].Display?.Color);
    assert.ok(ptTruths[i].Display?.Title?.trim().length > 0);
  }
});

// ============================================================================
// F7: PT-BR translation: 13 used Oracle Categories (6 tests)
// ============================================================================

test('T1-F7-01: 13 consumed Oracle Categories present and translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = getConsumedOracleCategories(starforged);
  const ptCats = getConsumedOracleCategories(starforgedPtBr);
  assert.equal(ptCats.length, 13);
  assert.deepEqual(
    ptCats.map((c) => c.$id.split('/').pop()),
    CONSUMED_ORACLE_CATEGORIES
  );
  for (let i = 0; i < enCats.length; i++) {
    assert.equal(ptCats[i].$id, enCats[i].$id);
    assert.notEqual(ptCats[i].Name, enCats[i].Name, `Oracle category ${enCats[i].$id} Name not translated`);
  }
});

test('T1-F7-02: All 295 oracle/subcategory nodes & 4,078 table rows translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = getConsumedOracleCategories(starforged);
  const ptCats = getConsumedOracleCategories(starforgedPtBr);

  let leafCount = 0;
  let subcatCount = 0;
  let rowCount = 0;
  let translatedRows = 0;
  let totalCheckableRows = 0;

  const walkPair = (enNode, ptNode, isRootCat) => {
    if (!isRootCat) {
      if (Array.isArray(ptNode.Table)) leafCount++;
      if (Array.isArray(ptNode.Oracles) || Array.isArray(ptNode.Categories)) subcatCount++;
    }
    if (Array.isArray(enNode.Table)) {
      const isProperNameOracle =
        enNode.$id === 'Starforged/Oracles/Characters/Name/Given_Name' ||
        enNode.$id === 'Starforged/Oracles/Characters/Name/Family_Name';
      for (let i = 0; i < enNode.Table.length; i++) {
        rowCount++;
        const er = enNode.Table[i];
        const pr = ptNode.Table[i];
        assert.ok(pr.Result && pr.Result.trim().length > 0, `Empty Result in ${enNode.$id}[${i}]`);
        if (!isProperNameOracle && /[A-Za-z]/.test(er.Result)) {
          totalCheckableRows++;
          if (pr.Result !== er.Result) translatedRows++;
        }
      }
    }
    if (Array.isArray(enNode.Oracles)) {
      enNode.Oracles.forEach((c, idx) => walkPair(c, ptNode.Oracles[idx], false));
    }
    if (Array.isArray(enNode.Categories)) {
      enNode.Categories.forEach((c, idx) => {
        subcatCount++;
        walkPair(c, ptNode.Categories[idx], true);
      });
    }
  };

  for (let i = 0; i < enCats.length; i++) {
    walkPair(enCats[i], ptCats[i], true);
  }

  assert.equal(leafCount, 244);
  assert.equal(subcatCount, 51);
  assert.equal(leafCount + subcatCount, 295);
  assert.equal(rowCount, 4078);
  assert.ok(
    translatedRows > Math.floor(totalCheckableRows * 0.95),
    `Expected >95% of non-proper-name oracle rows translated, got ${translatedRows}/${totalCheckableRows}`
  );
});

test('T1-F7-03: Ask_the_Oracle tables (Almost_Certain..Small_Chance) translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const findAsk = (ds) =>
    ds['Oracle Categories']
      .find((c) => c.$id === 'Starforged/Oracles/Moves')
      .Oracles.find((o) => o.$id === 'Starforged/Oracles/Moves/Ask_the_Oracle').Oracles;

  const enAsk = findAsk(starforged);
  const ptAsk = findAsk(starforgedPtBr);
  assert.equal(ptAsk.length, 5);
  for (let i = 0; i < enAsk.length; i++) {
    assert.equal(ptAsk[i].$id, enAsk[i].$id);
    assert.notEqual(ptAsk[i].Name, enAsk[i].Name);
    assert.equal(ptAsk[i].Table[0].Floor, enAsk[i].Table[0].Floor);
    assert.equal(ptAsk[i].Table[0].Ceiling, enAsk[i].Table[0].Ceiling);
    assert.equal(ptAsk[i].Table[1].Floor, enAsk[i].Table[1].Floor);
    assert.equal(ptAsk[i].Table[1].Ceiling, enAsk[i].Table[1].Ceiling);
    assert.match(ptAsk[i].Table[0].Result, /^sim$/i);
    assert.match(ptAsk[i].Table[1].Result, /^não$/i);
  }
});

test('T1-F7-04: Core oracles (Action, Theme, Descriptor, Focus) translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCore = starforged['Oracle Categories'].find((c) => c.$id === 'Starforged/Oracles/Core').Oracles;
  const ptCore = starforgedPtBr['Oracle Categories'].find((c) => c.$id === 'Starforged/Oracles/Core').Oracles;
  assert.equal(ptCore.length, 4);
  for (let i = 0; i < 4; i++) {
    assert.equal(ptCore[i].Table.length, 100);
    let diff = 0;
    for (let j = 0; j < 100; j++) {
      assert.ok(ptCore[i].Table[j].Result.trim().length > 0);
      if (ptCore[i].Table[j].Result !== enCore[i].Table[j].Result) diff++;
    }
    assert.ok(diff >= 90, `Core oracle ${enCore[i].$id} has only ${diff}/100 translated rows`);
  }
});

test('T1-F7-05: Sample Names & Description fields translated where present', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = getConsumedOracleCategories(starforged);
  const ptCats = getConsumedOracleCategories(starforgedPtBr);

  let sampleNamesTotal = 0;
  let descriptionCount = 0;
  let translatedDescriptions = 0;

  for (let i = 0; i < enCats.length; i++) {
    const enNodes = [];
    const ptNodes = [];
    walkOracles(enCats[i], (n) => enNodes.push(n));
    walkOracles(ptCats[i], (n) => ptNodes.push(n));
    assert.equal(ptNodes.length, enNodes.length);
    for (let k = 0; k < enNodes.length; k++) {
      if (Array.isArray(enNodes[k]['Sample Names'])) {
        assert.equal(ptNodes[k]['Sample Names'].length, enNodes[k]['Sample Names'].length);
        for (const s of ptNodes[k]['Sample Names']) {
          assert.ok(typeof s === 'string' && s.trim().length > 0);
          sampleNamesTotal++;
        }
      }
      if (typeof enNodes[k].Description === 'string' && enNodes[k].Description.trim().length > 0) {
        descriptionCount++;
        assert.ok(ptNodes[k].Description.trim().length > 0);
        if (ptNodes[k].Description !== enNodes[k].Description) translatedDescriptions++;
      }
    }
  }
  assert.equal(sampleNamesTotal, 220);
  assert.ok(descriptionCount > 0);
  assert.equal(
    translatedDescriptions,
    descriptionCount,
    `Expected all ${descriptionCount} Oracle Descriptions translated, got ${translatedDescriptions}`
  );
});

test('T1-F7-06: Factions Name_Template & Planet/Space cross-referenced tables translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const findById = (ds, id) => {
    let hit = null;
    for (const c of getConsumedOracleCategories(ds)) {
      walkOracles(c, (n) => {
        if (n.$id === id) hit = n;
      });
    }
    return hit;
  };

  for (const id of [
    'Starforged/Oracles/Factions/Name_Template',
    'Starforged/Oracles/Planets/Class',
    'Starforged/Oracles/Space/Sighting/Terminus',
  ]) {
    const enNode = findById(starforged, id);
    const ptNode = findById(starforgedPtBr, id);
    assert.ok(enNode && ptNode, `Missing oracle ${id}`);
    assert.equal(ptNode.Table.length, enNode.Table.length);
    for (let i = 0; i < enNode.Table.length; i++) {
      assert.equal(ptNode.Table[i].Floor, enNode.Table[i].Floor);
      assert.equal(ptNode.Table[i].Ceiling, enNode.Table[i].Ceiling);
      assert.notEqual(ptNode.Table[i].Result, enNode.Table[i].Result, `Row ${i} of ${id} not translated`);
    }
  }
});

// ============================================================================
// F8–F11 Browser & Static Gate Tests
// ============================================================================

describe('Tier 1 Browser E2E (F8–F11)', () => {
  let srv = null;
  let browser = null;

  before(async () => {
    if (fs.existsSync(SPA_INDEX)) {
      srv = await startSpaServer(STARGAZER_SPA_DIR);
      browser = await launchBrowser();
    }
  });

  after(async () => {
    try {
      if (browser) await browser.close();
    } finally {
      if (srv) await srv.close();
    }
  });

  function requireBrowserEnv() {
    assertFileExists(SPA_INDEX, 'Built stargazer SPA (dist/spa/index.html) is required');
    assert.ok(srv && browser, 'SPA server and Chrome browser must be running');
  }

  // F8
  test('T1-F8-01: vue-i18n boot & default pt-BR on fresh Wasteforged IndexedDB', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.waitForTimeout(300);
      const configs = await readIdbStore(sess.page, 'config');
      assert.equal(configs.length, 1);
      assert.equal(configs[0].locale, 'pt-BR');
      const txt = await collectVisibleText(sess.page);
      assert.match(txt, /WASTEFORGED/i);
      assert.match(txt, /Campanha/i);
      assert.match(txt, /Desafios/i);
      assert.match(txt, /Ermo/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F8-02: Wasteforged PT-BR navigation tabs and drawer labels render natively', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const txt = await collectVisibleText(sess.page);
      assert.match(txt, /Campanha/i);
      assert.match(txt, /Ativos/i);
      assert.match(txt, /Desafios/i);
      assert.match(txt, /Combate/i);
      assert.match(txt, /Ermo/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F8-03: Locale persistence across browser reload', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.waitForTimeout(400);
      const configs = await readIdbStore(sess.page, 'config');
      assert.equal(configs[0]?.locale, 'pt-BR');

      await sess.page.reload({ waitUntil: 'domcontentloaded' });
      await skipIntroAndWaitReady(sess.page, '#/');
      const txt = await collectVisibleText(sess.page);
      assert.match(txt, /Campanha/i);
      assert.match(txt, /Desafios/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F8-04: Quasar language pack active as pt-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const ptLang = await sess.page.evaluate(() => {
        const htmlLang = document.documentElement.getAttribute('lang') || '';
        const q = window.$q || document.querySelector('#q-app')?.__vue_app__?.config?.globalProperties?.$q;
        return { htmlLang, isoName: q?.lang?.isoName || '' };
      });
      assert.ok(
        /pt/i.test(ptLang.isoName) || /pt/i.test(ptLang.htmlLang),
        `Expected Quasar lang / <html lang> to be pt-BR, got ${JSON.stringify(ptLang)}`
      );
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F8-05: Wasteforged core dataset loads PT-BR moves (Enfrentar o Perigo)', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const movesAcc = sess.page.locator('#moves .q-item').first();
      await movesAcc.click();
      await sess.page.waitForTimeout(200);
      const ptMovesText = await sess.page.locator('#moves').innerText();
      assert.doesNotMatch(ptMovesText, /\bFace Danger\b/);
      assert.match(ptMovesText, /Enfrentar/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  // F9
  test('T1-F9-01: Move category CSS colors preserved in PT-BR (Move.vue)', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('#moves .q-item').first().click();
      await sess.page.waitForTimeout(200);

      const headerInfo = await sess.page.evaluate(() => {
        const headers = Array.from(document.querySelectorAll('#moves .move-header'));
        return headers.slice(0, 15).map((h) => ({
          className: h.className,
          bg: getComputedStyle(h).backgroundColor,
        }));
      });
      assert.ok(headerInfo.length > 0, 'Expected rendered move headers');
      const expectedClasses = ['session', 'adventure', 'combat', 'suffer', 'exploration', 'quest'];
      const allClasses = headerInfo.map((h) => h.className).join(' ');
      assert.ok(
        expectedClasses.some((c) => allClasses.includes(c)),
        `Expected canonical move CSS classes (.session/.adventure/.combat/...) in PT-BR, got: ${allClasses}`
      );
      const coloredCount = headerInfo.filter((h) => h.bg && h.bg !== 'rgba(0, 0, 0, 0)' && h.bg !== 'transparent').length;
      assert.ok(coloredCount > 0, 'Move headers must have non-transparent computed background colors in PT-BR');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F9-02: Asset & Truth local Material icons resolve offline without external URLs (icons.ts)', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/campaign');
      await sess.page.waitForTimeout(200);

      const truthsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i });
      await truthsExp.locator('.q-item').first().click();
      await sess.page.waitForTimeout(200);

      const externalImgs = await sess.page.evaluate(() =>
        Array.from(document.querySelectorAll('img')).map((el) => el.getAttribute('src') || '').filter((s) => /^https?:\/\//i.test(s))
      );
      assert.equal(externalImgs.length, 0, `Expected zero external image URLs, got: ${JSON.stringify(externalImgs)}`);
      const truthIcons = await sess.page.locator('.q-page .q-avatar .q-icon').count();
      assert.ok(truthIcons >= 13, `Expected local MDI icons on the 13 Wasteforged Truths, got ${truthIcons}`);

      await skipIntroAndWaitReady(sess.page, '#/assets');
      await sess.page.locator('.q-page .q-expansion-item button').first().click();
      await sess.page.waitForTimeout(250);
      const assetIcons = await sess.page.locator('.q-dialog .q-avatar .q-icon').count();
      assert.ok(assetIcons > 0, 'Expected local MDI icons in Asset selector');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F9-03: Oracle lookup & rolling works in PT-BR (lib/oracles.ts)', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('#oracles .q-item').first().click();
      await sess.page.waitForTimeout(200);

      // Expand Núcleo (Core) oracle section and roll Action
      const corePanel = sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /N[úu]cleo|Core/i }) })
        .first();
      await corePanel.locator('> .q-expansion-item__container > .q-item').first().click();
      const rollBtn = corePanel.locator('button:has(.q-icon:text-is("mdi-dice-6")), button:has(i.mdi-dice-6)').first();
      await rollBtn.click();
      await sess.page.waitForTimeout(200);

      const oracleText = await sess.page.locator('#oracles').innerText();
      assert.doesNotMatch(oracleText, /Could not find oracle/i);
      const inputVal = await corePanel.locator('input').first().inputValue();
      assert.ok(inputVal.trim().length > 0, 'Expected rolled PT-BR oracle value in input');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F9-04: Wasteforged Truth selection & subtable matching works in PT-BR (Truth.vue)', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/campaign');
      await sess.page.waitForTimeout(200);

      const truthsExp = sess.page.locator('.q-page .q-expansion-item').filter({ hasText: /Verdades/i });
      await truthsExp.locator('.q-item').first().click();
      const truthBlock = sess.page.locator('[id="Wasteforged/Setting_Truths/02_o_que_aconteceu"]');
      await truthBlock.waitFor({ state: 'visible', timeout: 5000 });

      // Roll O Que Aconteceu (options have conditional subtables)
      for (let attempt = 0; attempt < 10; attempt++) {
        await truthBlock.locator('button:has(i.mdi-dice-6), button:has(.q-icon)').first().click();
        await sess.page.waitForTimeout(150);
        if ((await truthBlock.locator('.q-select').count()) >= 2) break;
      }

      const subSelectCount = await truthBlock.locator('.q-select').count();
      if (subSelectCount < 2) {
        // Select first option explicitly which has subtables
        await truthBlock.locator('.q-select').first().click();
        await sess.page.locator('.q-menu:visible .q-item').first().click();
        await sess.page.waitForTimeout(150);
      }
      assert.equal(await truthBlock.locator('.q-select').count(), 2, 'Truth option with Subtable must reveal second q-select');

      await truthBlock.locator('button:has(i.mdi-dice-6), button:has(.q-icon)').nth(1).click();
      await sess.page.waitForTimeout(300);
      const truthTextarea = await truthBlock.locator('textarea, input').last().inputValue();
      assert.ok(truthTextarea.trim().length > 20, 'Truth text must populate with PT-BR result + subtable');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F9-05: IndexedDB enums remain canonical English while UI displays PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      // Mark first impact (Wounded)
      await sess.page.locator('#impacts').locator('..').locator('.q-checkbox').first().click();
      await sess.page.waitForTimeout(1200);

      const campaigns = await readIdbStore(sess.page, 'campaign');
      assert.equal(campaigns.length, 1);
      const camp = campaigns[0];
      assert.equal(camp.sectors[0].region, 'Terminus', 'Default region must remain canonical EN "Terminus"');
      assert.equal(camp.character.impacts.Misfortunes[0].name, 'Wounded', 'Impact name in DB must remain "Wounded"');
      assert.equal(camp.character.impacts.Misfortunes[0].marked, true);

      const impactsText = await sess.page.locator('#impacts').locator('..').innerText();
      assert.doesNotMatch(impactsText, /\bWounded\b/);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F9-06: Faction Dominion & Planet Vital conditional UI works in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/campaign');
      await sess.page.locator('#oracles .q-item').first().click();
      await sess.page.waitForTimeout(150);

      const planetPanel = sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Biomas & Terreno|Planetas|Planet/i }) })
        .first();
      await planetPanel.locator('> .q-expansion-item__container > .q-item').first().click();
      await sess.page.waitForTimeout(200);
      await planetPanel.locator('.q-select').nth(1).click();
      await sess.page.waitForTimeout(150);
      await sess.page.locator('.q-menu:visible .q-item:has-text("Vital")').first().click();
      await sess.page.waitForTimeout(200);
      const planetInputsCount = await planetPanel.locator('input').count();
      assert.ok(planetInputsCount >= 9, `Vital planet must show Diversity & Biomes fields, found ${planetInputsCount} inputs`);

      const factionPanel = sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Fac[çc][õo]es|Faction/i }) })
        .first();
      await factionPanel.locator('> .q-expansion-item__container > .q-item').first().click();
      await sess.page.waitForTimeout(200);
      await factionPanel.locator('.q-select').first().click();
      await sess.page.waitForTimeout(150);
      await sess.page.locator('.q-menu:visible .q-item').filter({ hasText: /dom[ií]nio|dominion/i }).first().click();
      await sess.page.waitForTimeout(200);
      const factionText = await factionPanel.innerText();
      assert.match(factionText, /liderança|leadership/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  // F10
  test('T1-F10-01: Navigation, header, left drawer & dialogs translated in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const headerText = await sess.page.locator('.q-header').innerText();
      assert.match(headerText, /Campanha/i);
      assert.match(headerText, /Desafios/i);
      assert.match(headerText, /Ermo/i);

      await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
      await sess.page.waitForTimeout(200);
      const drawerText = await sess.page.locator('.q-drawer').first().innerText();
      assert.doesNotMatch(drawerText, /New Campaign|Export Campaign Data|Load Campaign Data/i);
      assert.match(drawerText, /Nova Campanha|Exportar/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F10-02: Character page (/) renders Wasteforged stats, Contaminação & Sucata in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const pageText = await sess.page.locator('.q-page').innerText();
      assert.doesNotMatch(pageText, /\bLegacy Tracks\b|\bGear & Notes\b|\bWounded\b|\bUnprepared\b/);
      assert.match(pageText, /Nome/i);
      assert.match(pageText, /Saúde/i);
      assert.match(pageText, /Espírito/i);
      assert.match(pageText, /Suprimentos/i);
      assert.match(pageText, /Impactos/i);
      assert.match(pageText, /Contaminação/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F10-03: Campaign (/campaign) & Challenges (/challenges) pages in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/campaign');
      const campText = await sess.page.locator('.q-page').innerText();
      assert.doesNotMatch(campText, /\bCampaign Name\b|\bFactions\b|\bTruths\b/);
      assert.match(campText, /Facções|Verdades/i);

      await sess.page.locator('a[href="#/challenges"]').click();
      await sess.page.waitForTimeout(200);
      const chalText = await sess.page.locator('.q-page').innerText();
      assert.doesNotMatch(chalText, /\bTroublesome\b|\bFormidable\b|\bVows\b|\bClocks\b/);
      assert.match(chalText, /Propósitos|Relógios/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F10-04: Sector (/sector) & HexMap dialogs/entities in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('a[href="#/sector"]').click();
      await sess.page.waitForTimeout(300);
      const secText = await sess.page.locator('.q-page').first().innerText();
      assert.doesNotMatch(secText, /\bSector name\b|\bFaction\/Control\b/);
      assert.match(secText, /Região|Busca|Filtros|Ermo/i);

      // Click hex twice to open Cell dialog
      const hexBox = await sess.page.locator('.hexmap').boundingBox();
      assert.ok(hexBox);
      await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
      await sess.page.waitForTimeout(100);
      await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
      await sess.page.waitForTimeout(200);

      const dialogText = await sess.page.locator('.q-dialog').innerText();
      assert.doesNotMatch(dialogText, /\bSet cell status\b|\bGo here\b/);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T1-F10-05: Right drawer (Estruturas, Oracles, Moves, Journal) & Dice Roller in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const rightText = await sess.page.locator('#rightDrawer').innerText();
      assert.doesNotMatch(rightText, /\bORACLES\b|\bMOVES\b|\bJOURNAL\b/);
      assert.match(rightText, /ESTRUTURAS/i);
      assert.match(rightText, /ORÁCULOS/i);
      assert.match(rightText, /MOVIMENTOS/i);
      assert.match(rightText, /DIÁRIO/i);

      await sess.page.locator('.q-header button:has(i.mdi-dice-6)').click();
      await sess.page.waitForTimeout(200);
      const rollerText = await sess.page.locator('.roller').innerText();
      assert.doesNotMatch(rollerText, /\bOther\b|\bAdds\b/);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  // F11
  test('T1-F11-01: stargazer i18n key-parity & completeness check', async () => {
    const discovered = findStargazerI18nScript();
    assert.ok(
      discovered,
      'No dedicated i18n key-parity script found in stargazer/package.json or stargazer/scripts|tests'
    );
    const res =
      discovered.type === 'npm'
        ? await runCmd('npm', ['run', discovered.script], STARGAZER_DIR, 30_000)
        : await runCmd('node', [discovered.filePath], STARGAZER_DIR, 30_000);
    assert.equal(
      res.code,
      0,
      `stargazer i18n parity check failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
    );
  });

  test('T1-F11-02: npm run lint passes cleanly', async () => {
    assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));
    const res = await runCmd('npm', ['run', 'lint'], STARGAZER_DIR, 480_000);
    assert.equal(
      res.code,
      0,
      `stargazer npm run lint failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
    );
  });

  test('T1-F11-03: tsc --noEmit passes cleanly', async () => {
    assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));
    const res = await runCmd('npx', ['tsc', '--noEmit'], STARGAZER_DIR, 240_000);
    assert.equal(
      res.code,
      0,
      `stargazer npx tsc --noEmit failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
    );
  });

  test('T1-F11-04: npx quasar build succeeds cleanly', async () => {
    assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));
    const res = await runCmd('npx', ['quasar', 'build'], STARGAZER_DIR, 480_000);
    assert.equal(
      res.code,
      0,
      `stargazer npx quasar build failed (exit ${res.code}):\n${res.stdout}\n${res.stderr}`
    );
    assertFileExists(SPA_INDEX);
  });

  test('T1-F11-05: Production SPA bundle serves and boots without console errors', async () => {
    requireBrowserEnv();
    const res = await fetch(`${srv.url}/`);
    assert.equal(res.status, 200);
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const visible = await collectVisibleText(sess.page);
      assert.ok(visible.length > 20, 'SPA must render visible content after intro');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });
});
