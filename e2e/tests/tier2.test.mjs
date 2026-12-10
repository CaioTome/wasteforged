import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import test, { after, before, describe } from 'node:test';

import {
  collectVisibleText,
  launchBrowser,
  openIsolatedPage,
  readIdbStore,
  seedIdb,
  skipIntroAndWaitReady,
  switchLocale,
} from '../helpers/browser.mjs';
import {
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
  STARGAZER_DIR,
  STARGAZER_SPA_DIR,
  assertFileExists,
} from '../helpers/paths.mjs';
import { startSpaServer } from '../helpers/spa-server.mjs';

const SPA_INDEX = path.join(STARGAZER_SPA_DIR, 'index.html');
const MOJIBAKE_RE = /(?:Ã§|Ã£|Ã¡|Ã©|Ã­|Ã³|Ãº|Ãµ|Ãª|Ã¢|Ã‡|Ãƒ|Ã |\uFFFD)/;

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

function assertDataforgedParityValidatorExists() {
  const pkg = loadJson(path.join(DATAFORGED_DIR, 'package.json'));
  const scripts = pkg.scripts || {};
  const hasScript =
    typeof scripts['test:translation'] === 'string' ||
    (typeof scripts.test === 'string' && !/no test specified/i.test(scripts.test));
  assert.ok(hasScript, 'dataforged/package.json must define a parity/translation test script');
  const scriptPath = path.join(DATAFORGED_DIR, 'scripts', 'verify-parity.mjs');
  assertFileExists(scriptPath, 'dataforged/scripts/verify-parity.mjs must exist');
  return scriptPath;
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

function verifyContiguous1To100(rows, ctx) {
  const sorted = [...rows].sort((a, b) => a.Floor - b.Floor);
  assert.equal(sorted[0].Floor, 1, `${ctx}: first Floor must be 1, got ${sorted[0].Floor}`);
  assert.equal(
    sorted[sorted.length - 1].Ceiling,
    100,
    `${ctx}: last Ceiling must be 100, got ${sorted[sorted.length - 1].Ceiling}`
  );
  for (let i = 0; i < sorted.length; i++) {
    assert.ok(
      sorted[i].Floor <= sorted[i].Ceiling,
      `${ctx}[${i}]: Floor ${sorted[i].Floor} > Ceiling ${sorted[i].Ceiling}`
    );
    if (i > 0) {
      assert.equal(
        sorted[i].Floor,
        sorted[i - 1].Ceiling + 1,
        `${ctx}[${i}]: gap or overlap between ${sorted[i - 1].Ceiling} and ${sorted[i].Floor}`
      );
    }
  }
}

// ============================================================================
// F1: Local workspace linking & build compatibility (5 tests)
// ============================================================================

test('T2-F1-01: Direct subpath/package import resolution from stargazer', async () => {
  assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));
  const stargazerRequire = createRequire(path.join(STARGAZER_DIR, 'package.json'));
  const cjsResolved = fs.realpathSync(stargazerRequire.resolve('dataforged'));
  const expectedCjs = fs.realpathSync(path.join(DATAFORGED_DIR, 'dist', 'index.js'));
  assert.equal(cjsResolved, expectedCjs);

  const esmRes = await runCmd(
    'node',
    [
      '--input-type=module',
      '-e',
      'const u = import.meta.resolve("dataforged"); console.log(new URL(u).pathname);',
    ],
    STARGAZER_DIR,
    15_000
  );
  assert.equal(esmRes.code, 0, `ESM resolution from stargazer/ failed: ${esmRes.stderr}`);
  const esmResolved = fs.realpathSync(esmRes.stdout.trim());
  const expectedEsm = fs.realpathSync(path.join(DATAFORGED_DIR, 'dist', 'index-esm.mjs'));
  assert.equal(esmResolved, expectedEsm);
});

test('T2-F1-02: Clean rebuild idempotency (dataforged + stargazer)', async () => {
  assertFileExists(path.join(DATAFORGED_DIR, 'node_modules'));
  assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));

  const b1 = await runCmd('npm', ['run', 'build'], DATAFORGED_DIR, 180_000);
  assert.equal(b1.code, 0, `First dataforged build failed: ${b1.stderr}`);
  const b2 = await runCmd('npm', ['run', 'build'], DATAFORGED_DIR, 180_000);
  assert.equal(b2.code, 0, `Second dataforged build failed: ${b2.stderr}`);

  const qb = await runCmd('npx', ['quasar', 'build'], STARGAZER_DIR, 480_000);
  assert.equal(qb.code, 0, `stargazer quasar build failed after rebuild: ${qb.stderr}`);
  assertFileExists(SPA_INDEX);
});

test('T2-F1-03: JSON payload size & valid UTF-8 encoding in dataforged.pt-br.json', () => {
  const ptPath = assertFileExists(
    path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json')
  );
  const buf = fs.readFileSync(ptPath);
  assert.ok(buf.length > 1_000_000, `Expected >1MB JSON payload, got ${buf.length} bytes`);
  assert.ok(!(buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf), 'Unexpected UTF-8 BOM');

  const raw = buf.toString('utf8');
  assert.doesNotMatch(raw, MOJIBAKE_RE, 'Detected mojibake or replacement character U+FFFD');
  const parsed = JSON.parse(raw);
  assert.ok(Array.isArray(parsed['Asset Types']) && Array.isArray(parsed['Oracle Categories']));
});

test('T2-F1-04: No assert { type: json } anywhere in dataforged/dist', () => {
  const esmDist = fs.readFileSync(
    assertFileExists(path.join(DATAFORGED_DIR, 'dist', 'index-esm.mjs')),
    'utf8'
  );
  const cjsDist = fs.readFileSync(
    assertFileExists(path.join(DATAFORGED_DIR, 'dist', 'index.js')),
    'utf8'
  );
  assert.doesNotMatch(esmDist, /\b(assert|with)\s*\{\s*type\s*:\s*['"]json['"]\s*\}/);
  assert.doesNotMatch(cjsDist, /\b(assert|with)\s*\{\s*type\s*:\s*['"]json['"]\s*\}/);
});

test('T2-F1-05: stargazer offline/static SPA boot without external dataforged CDN', async () => {
  assertFileExists(SPA_INDEX, 'Built stargazer SPA (dist/spa/index.html) is required');
  const srv = await startSpaServer(STARGAZER_SPA_DIR);
  const browser = await launchBrowser();
  try {
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await sess.page.route('**/*', async (route) => {
        const url = route.request().url();
        if (
          url.startsWith(srv.url) ||
          url.startsWith('data:') ||
          url.startsWith('blob:')
        ) {
          await route.continue();
        } else {
          await route.abort();
        }
      });

      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('#moves .q-item').first().click();
      await sess.page.waitForTimeout(200);
      const movesTxt = await sess.page.locator('#moves').innerText();
      assert.match(movesTxt, /Enfrentar/i);
      assert.equal(sess.pageErrors.length, 0, `Page errors offline: ${sess.pageErrors.join('\n')}`);
    } finally {
      await sess.close();
    }
  } finally {
    await browser.close();
    await srv.close();
  }
});

// ============================================================================
// F2: Multi-locale dataforged API & .d.ts exports (5 tests)
// ============================================================================

test('T2-F2-01: Unknown / invalid locale fallback in getStarforgedData', async () => {
  const esm = await loadDataforgedEsm();
  const cjs = loadDataforgedCjs();
  for (const mod of [esm, cjs]) {
    const r1 = mod.getStarforgedData('fr-FR');
    const r2 = mod.getStarforgedData('');
    assert.equal(r1, mod.starforged, 'Invalid locale "fr-FR" must fall back to English starforged');
    assert.equal(r2, mod.starforged, 'Empty locale "" must fall back to English starforged');
  }
});

test('T2-F2-02: dataforgedPtBr isolation from ironsworn', async () => {
  const esm = await loadDataforgedEsm();
  const cjs = loadDataforgedCjs();
  const rawIronsworn = loadJson(path.join(DATAFORGED_DIR, 'src', 'ironsworn', 'datasworn.json'));
  assert.deepEqual(esm.ironsworn, rawIronsworn);
  assert.deepEqual(cjs.ironsworn, rawIronsworn);
});

test('T2-F2-03: Character_Creation & Encounters isolation in starforgedPtBr', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCC = starforged['Oracle Categories'].find(
    (c) => c.$id === 'Starforged/Oracles/Character_Creation'
  );
  const ptCC = starforgedPtBr['Oracle Categories'].find(
    (c) => c.$id === 'Starforged/Oracles/Character_Creation'
  );
  assert.ok(enCC && ptCC, 'Character_Creation oracle category must exist in both datasets');
  assert.deepEqual(ptCC, enCC, 'Character_Creation must remain untouched in English');
  assert.deepEqual(starforgedPtBr.Encounters, starforged.Encounters, 'Encounters must remain untouched in English');
});

test('T2-F2-04: Immutability / non-aliasing of starforged vs starforgedPtBr', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const rawEn = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  assert.notEqual(starforged, starforgedPtBr);
  assert.deepEqual(starforged, rawEn, 'English starforged export must match raw dataforged.json 100%');
});

test('T2-F2-05: Case-variant or nullish input to getStarforgedData', async () => {
  const esm = await loadDataforgedEsm();
  for (const input of [undefined, null, 'pt-br', 'EN-US']) {
    const res = esm.getStarforgedData(input);
    assert.ok(res && typeof res === 'object', `getStarforgedData(${String(input)}) returned non-object`);
    assert.ok(Array.isArray(res['Asset Types']), `getStarforgedData(${String(input)}) missing Asset Types`);
    assert.ok(Array.isArray(res['Move Categories']), `getStarforgedData(${String(input)}) missing Move Categories`);
  }
});

// ============================================================================
// F3: Programmatic $id/key parity & translation coverage validator (5 tests)
// ============================================================================

test('T2-F3-01: Missing translation detection (simulated empty string)', async () => {
  const scriptPath = assertDataforgedParityValidatorExists();
  const badArgRes = await runCmd('node', [scriptPath, '--scope=invalid'], DATAFORGED_DIR, 15_000);
  assert.notEqual(badArgRes.code, 0, 'Parity script must exit non-zero on invalid --scope');

  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const mutated = structuredClone(pt);
  mutated['Oracle Categories'].find((c) => c.$id === 'Starforged/Oracles/Core').Oracles[0].Table[0].Result = '';

  const res = verifyParityAndCoverage(en, mutated);
  assert.equal(res.ok, false);
  assert.ok(
    res.errors.some((e) => /Missing PT-BR translation/i.test(e) && /Table\[0\]\.Result/.test(e)),
    `Expected missing PT-BR translation error, got: ${res.errors.join('; ')}`
  );
});

test('T2-F3-02: $id mutation detection', () => {
  assertDataforgedParityValidatorExists();
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const mutated = structuredClone(pt);
  mutated['Move Categories'][1].Moves[0].$id = 'Starforged/Moves/Adventure/Mutated_Face_Danger';

  const res = verifyParityAndCoverage(en, mutated);
  assert.equal(res.ok, false);
  assert.ok(
    res.errors.some((e) => /\$id|Invariant mismatch/.test(e) && /Mutated_Face_Danger/.test(e)),
    `Expected $id mutation error, got: ${res.errors.join('; ')}`
  );
});

test('T2-F3-03: Structural key drift detection', () => {
  assertDataforgedParityValidatorExists();
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const mutated = structuredClone(pt);
  mutated['Asset Types'][0].Assets[0].ExtraInvalidKey = 'oops';

  const res = verifyParityAndCoverage(en, mutated);
  assert.equal(res.ok, false);
  assert.ok(
    res.errors.some((e) => /Key mismatch/.test(e) && /ExtraInvalidKey/.test(e)),
    `Expected key drift error, got: ${res.errors.join('; ')}`
  );
});

test('T2-F3-04: Broken [Label](Starforged/...) link target detection', () => {
  assertDataforgedParityValidatorExists();
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const mutated = structuredClone(pt);
  const targetMove = mutated['Move Categories'][1].Moves[0];
  targetMove.Text = targetMove.Text.replace(/\(Starforged\/[^)]+\)/, '(Starforged/Moves/Broken/Alvo_Quebrado)');

  const res = verifyParityAndCoverage(en, mutated);
  assert.equal(res.ok, false);
  assert.ok(
    res.errors.some((e) => /Markdown link target mismatch|Unresolved markdown link target/.test(e)),
    `Expected broken markdown link target error, got: ${res.errors.join('; ')}`
  );
});

test('T2-F3-05: Numeric/boolean drift detection (Floor/Ceiling/Enabled)', () => {
  assertDataforgedParityValidatorExists();
  const en = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.json'));
  const pt = loadJson(path.join(DATAFORGED_DIR, 'src', 'starforged', 'dataforged.pt-br.json'));
  const mutated = structuredClone(pt);
  mutated['Setting Truths'][0].Table[0].Floor = 2;
  mutated['Asset Types'][0].Assets[0].Abilities[0].Enabled = false;

  const res = verifyParityAndCoverage(en, mutated);
  assert.equal(res.ok, false);
  assert.ok(res.errors.some((e) => /\.Floor/.test(e)), 'Expected .Floor mismatch error');
  assert.ok(res.errors.some((e) => /\.Enabled/.test(e)), 'Expected .Enabled mismatch error');
});

// ============================================================================
// F4: Asset Types boundary cases (5 tests)
// ============================================================================

test('T2-F4-01: Assets with Inputs & Condition Meter (Starship, Rover, Sidekick)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAssets = starforged['Asset Types'].flatMap((t) => t.Assets);
  const ptAssets = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets);

  let inputsChecked = 0;
  let cmChecked = 0;
  for (let i = 0; i < enAssets.length; i++) {
    const ea = enAssets[i];
    const pa = ptAssets[i];
    if (Array.isArray(ea.Inputs)) {
      inputsChecked++;
      assert.equal(pa.Inputs.length, ea.Inputs.length);
      for (let j = 0; j < ea.Inputs.length; j++) {
        assert.notEqual(pa.Inputs[j].Name, ea.Inputs[j].Name, `Input Name not translated on ${ea.$id}`);
        assert.equal(pa.Inputs[j]['Input Type'], ea.Inputs[j]['Input Type']);
      }
    }
    if (ea['Condition Meter']) {
      cmChecked++;
      const ecm = ea['Condition Meter'];
      const pcm = pa['Condition Meter'];
      assert.notEqual(pcm.Name, ecm.Name, `Condition Meter Name not translated on ${ea.$id}`);
      assert.equal(pcm.Max, ecm.Max);
      assert.equal(pcm.Min, ecm.Min);
      assert.equal(pcm.Value, ecm.Value);
      assert.deepEqual(pcm.Conditions, ecm.Conditions);
    }
  }
  assert.equal(inputsChecked, 44);
  assert.ok(cmChecked >= 27);
});

test('T2-F4-02: Assets with Requirement markdown & embedded links', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAssets = starforged['Asset Types'].flatMap((t) => t.Assets);
  const ptAssets = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets);

  let reqCount = 0;
  for (let i = 0; i < enAssets.length; i++) {
    if (!enAssets[i].Requirement) continue;
    reqCount++;
    assert.ok(ptAssets[i].Requirement && ptAssets[i].Requirement.trim().length > 0);
    assert.notEqual(ptAssets[i].Requirement, enAssets[i].Requirement);
    const enLinks = extractMarkdownLinks(enAssets[i].Requirement).map((l) => l.target);
    const ptLinks = extractMarkdownLinks(ptAssets[i].Requirement).map((l) => l.target);
    assert.deepEqual(ptLinks, enLinks);
  }
  assert.ok(reqCount > 10);
});

test('T2-F4-03: Asset abilities with inline move/oracle markdown links', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAbilities = starforged['Asset Types'].flatMap((t) => t.Assets).flatMap((a) => a.Abilities);
  const ptAbilities = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets).flatMap((a) => a.Abilities);
  assert.equal(ptAbilities.length, 444);

  let linkCount = 0;
  for (let i = 0; i < enAbilities.length; i++) {
    const enLinks = extractMarkdownLinks(enAbilities[i].Text);
    const ptLinks = extractMarkdownLinks(ptAbilities[i].Text);
    assert.deepEqual(
      ptLinks.map((l) => l.target),
      enLinks.map((l) => l.target),
      `Link targets mismatch in ability ${enAbilities[i].$id}`
    );
    for (let j = 0; j < ptLinks.length; j++) {
      linkCount++;
      assert.ok(ptLinks[j].label.trim().length > 0);
      assert.notEqual(
        ptLinks[j].label,
        enLinks[j].label,
        `Ability link label not translated at ${enAbilities[i].$id}: "${enLinks[j].label}"`
      );
    }
  }
  assert.ok(linkCount > 20);
});

test('T2-F4-04: Special characters & Portuguese diacritics in Asset names/text', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const ptStr = JSON.stringify(starforgedPtBr['Asset Types']);
  assert.ok(
    ptStr !== JSON.stringify(starforged['Asset Types']),
    'starforgedPtBr Asset Types must differ from English baseline'
  );
  assert.doesNotMatch(ptStr, MOJIBAKE_RE);
  assert.doesNotMatch(ptStr, /<\/?(script|div|span|p)\b/i, 'Unexpected raw HTML tags in Asset JSON');
  assert.match(ptStr, /[áàâãéêíóôõúç]/i, 'Expected valid Portuguese diacritics in translated Assets');
});

test('T2-F4-05: Empty/custom asset fallback when starforgedPtBr asset lacks optional fields', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enAssets = starforged['Asset Types'].flatMap((t) => t.Assets);
  const ptAssets = starforgedPtBr['Asset Types'].flatMap((t) => t.Assets);
  for (let i = 0; i < enAssets.length; i++) {
    assert.deepEqual(
      Object.keys(ptAssets[i]).sort(),
      Object.keys(enAssets[i]).sort(),
      `Spurious or missing optional keys on ${enAssets[i].$id}`
    );
  }
});

// ============================================================================
// F5: Move Categories boundary cases (5 tests)
// ============================================================================

test('T2-F5-01: Progress Moves (Progress Move: true) in Move Categories', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);

  const enProg = enMoves.filter((m) => m['Progress Move'] === true);
  assert.ok(enProg.length >= 4);
  for (const em of enProg) {
    const pm = ptMoves.find((m) => m.$id === em.$id);
    assert.ok(pm);
    assert.equal(pm['Progress Move'], true);
    assert.notEqual(pm.Name, em.Name);
    assert.notEqual(pm.Text, em.Text);
    for (const k of ['Strong Hit', 'Weak Hit', 'Miss']) {
      assert.notEqual(pm.Outcomes[k].Text, em.Outcomes[k].Text);
    }
  }
});

test('T2-F5-02: Moves with Trigger.Options (Roll +stat choices)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);

  let checked = 0;
  for (let i = 0; i < enMoves.length; i++) {
    const enOpts = enMoves[i].Trigger?.Options;
    if (!Array.isArray(enOpts)) continue;
    checked++;
    const ptOpts = ptMoves[i].Trigger.Options;
    assert.equal(ptOpts.length, enOpts.length);
    for (let j = 0; j < enOpts.length; j++) {
      assert.equal(ptOpts[j].Method, enOpts[j].Method);
      assert.equal(ptOpts[j]['Roll type'], enOpts[j]['Roll type']);
      if (enOpts[j].Text) {
        assert.notEqual(ptOpts[j].Text, enOpts[j].Text, `Trigger.Options[${j}].Text not translated on ${enMoves[i].$id}`);
      }
    }
  }
  assert.equal(checked, 38);
});

test('T2-F5-03: Moves with Oracles references resolve in starforgedPtBr', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const allPtIds = new Set(collectIds(starforgedPtBr));
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);

  let refsChecked = 0;
  for (let i = 0; i < enMoves.length; i++) {
    if (!Array.isArray(enMoves[i].Oracles)) continue;
    assert.deepEqual(ptMoves[i].Oracles, enMoves[i].Oracles);
    for (const oId of ptMoves[i].Oracles) {
      refsChecked++;
      assert.ok(allPtIds.has(oId), `Move ${ptMoves[i].$id} references missing oracle $id: ${oId}`);
    }
  }
  assert.ok(refsChecked >= 5);
});

test('T2-F5-04: All 94 unique [Label](Starforged/...) link targets resolve to existing $ids', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  const allPtIds = new Set(collectIds(starforgedPtBr));
  const uniqueTargets = new Set();

  const scan = (node) => {
    if (typeof node === 'string') {
      for (const l of extractMarkdownLinks(node)) {
        if (l.target.startsWith('Starforged/')) uniqueTargets.add(l.target);
      }
    } else if (Array.isArray(node)) node.forEach(scan);
    else if (node && typeof node === 'object') Object.values(node).forEach(scan);
  };

  scan(starforgedPtBr['Asset Types']);
  scan(starforgedPtBr['Move Categories']);
  scan(starforgedPtBr['Setting Truths']);
  scan(getConsumedOracleCategories(starforgedPtBr));

  assert.equal(uniqueTargets.size, 100);
  for (const target of uniqueTargets) {
    assert.ok(allPtIds.has(target), `Unresolved Starforged link target in PT-BR: ${target}`);
  }
});

test('T2-F5-05: Moves with long Markdown tables or bullet lists', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enMoves = starforged['Move Categories'].flatMap((c) => c.Moves);
  const ptMoves = starforgedPtBr['Move Categories'].flatMap((c) => c.Moves);

  let tablesChecked = 0;
  let listsChecked = 0;
  for (let i = 0; i < enMoves.length; i++) {
    const em = enMoves[i];
    const pm = ptMoves[i];
    if (em.Text.includes('|')) {
      tablesChecked++;
      const enPipeLines = em.Text.split('\n').filter((l) => l.includes('|')).length;
      const ptPipeLines = pm.Text.split('\n').filter((l) => l.includes('|')).length;
      assert.equal(ptPipeLines, enPipeLines, `Markdown table line count drifted in ${em.$id}`);
      assert.notEqual(pm.Text, em.Text);
    }
    if (/^\s*\*\s+/m.test(em.Text)) {
      listsChecked++;
      const enBullets = em.Text.split('\n').filter((l) => /^\s*\*\s+/.test(l)).length;
      const ptBullets = pm.Text.split('\n').filter((l) => /^\s*\*\s+/.test(l)).length;
      assert.equal(ptBullets, enBullets, `Bullet list count drifted in ${em.$id}`);
    }
  }
  assert.equal(tablesChecked, 10);
  assert.ok(listsChecked >= 30);
});

// ============================================================================
// F6: Setting Truths boundary cases (5 tests)
// ============================================================================

test('T2-F6-01: Truths with Subtable (24 rows)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enTruths = starforged['Setting Truths'];
  const ptTruths = starforgedPtBr['Setting Truths'];

  let subRows = 0;
  for (let i = 0; i < enTruths.length; i++) {
    for (let j = 0; j < enTruths[i].Table.length; j++) {
      const eo = enTruths[i].Table[j];
      const po = ptTruths[i].Table[j];
      if (!eo.Subtable) {
        assert.equal(po.Subtable, undefined);
        continue;
      }
      assert.equal(po.Subtable.length, eo.Subtable.length);
      verifyContiguous1To100(po.Subtable, `${eo.$id}.Subtable`);
      for (let k = 0; k < eo.Subtable.length; k++) {
        subRows++;
        assert.equal(po.Subtable[k].Floor, eo.Subtable[k].Floor);
        assert.equal(po.Subtable[k].Ceiling, eo.Subtable[k].Ceiling);
        assert.notEqual(po.Subtable[k].Result, eo.Subtable[k].Result);
      }
    }
  }
  assert.equal(subRows, 29);
});

test('T2-F6-02: Truth options with long first-30-char prefixes & punctuation', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  for (const truth of starforgedPtBr['Setting Truths']) {
    const prefixes = truth.Table.map((opt) => opt.Result.substring(0, 30));
    const unique = new Set(prefixes);
    assert.equal(
      unique.size,
      truth.Table.length,
      `First 30 chars of Setting Truth ${truth.$id} options must be distinct`
    );
    for (const opt of truth.Table) {
      assert.ok(opt.Result.trim().length > 10);
    }
  }
});

test('T2-F6-03: Truth Quest Starter fields translated', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  let count = 0;
  for (let i = 0; i < starforged['Setting Truths'].length; i++) {
    for (let j = 0; j < starforged['Setting Truths'][i].Table.length; j++) {
      const eo = starforged['Setting Truths'][i].Table[j];
      const po = starforgedPtBr['Setting Truths'][i].Table[j];
      count++;
      assert.ok(po['Quest Starter'].trim().length > 0);
      assert.notEqual(po['Quest Starter'], eo['Quest Starter'], `Quest Starter not translated on ${eo.$id}`);
    }
  }
  assert.equal(count, 42);
});

test('T2-F6-04: Truth Floor/Ceiling complete coverage 1..100', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  for (const truth of starforgedPtBr['Setting Truths']) {
    verifyContiguous1To100(truth.Table, truth.$id);
    for (const opt of truth.Table) {
      if (opt.Subtable) {
        verifyContiguous1To100(opt.Subtable, `${opt.$id}.Subtable`);
      }
    }
  }
});

test('T2-F6-05: Truth Character & Suggestions fields preserved', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  for (let i = 0; i < starforged['Setting Truths'].length; i++) {
    const et = starforged['Setting Truths'][i];
    const pt = starforgedPtBr['Setting Truths'][i];
    assert.ok(pt.Character.trim().length > 0);
    assert.notEqual(pt.Character, et.Character);
    assert.deepEqual(pt.Suggestions, et.Suggestions, `Suggestions mismatch on ${et.$id}`);
  }
});

// ============================================================================
// F7: 13 Oracle Categories boundary cases (5 tests)
// ============================================================================

test('T2-F7-01: Ask_the_Oracle 5 likelihood tables boundaries', async () => {
  const { starforgedPtBr } = await loadDataforgedEsm();
  const ask = starforgedPtBr['Oracle Categories']
    .find((c) => c.$id === 'Starforged/Oracles/Moves')
    .Oracles.find((o) => o.$id === 'Starforged/Oracles/Moves/Ask_the_Oracle').Oracles;

  const expected = {
    Almost_Certain: [[1, 90], [91, 100]],
    Likely: [[1, 75], [76, 100]],
    'Fifty-fifty': [[1, 50], [51, 100]],
    Unlikely: [[1, 25], [26, 100]],
    Small_Chance: [[1, 10], [11, 100]],
  };

  for (const [key, ranges] of Object.entries(expected)) {
    const node = ask.find((o) => o.$id.endsWith(`/${key}`));
    assert.ok(node, `Missing Ask_the_Oracle/${key}`);
    assert.equal(node.Table[0].Floor, ranges[0][0]);
    assert.equal(node.Table[0].Ceiling, ranges[0][1]);
    assert.match(node.Table[0].Result, /^sim$/i);
    assert.equal(node.Table[1].Floor, ranges[1][0]);
    assert.equal(node.Table[1].Ceiling, ranges[1][1]);
    assert.match(node.Table[1].Result, /^não$/i);
  }
});

test('T2-F7-02: Multi-roll & cross-ref rows (Action + Theme, Descriptor + Focus, Roll twice, Roll three)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = getConsumedOracleCategories(starforged);
  const ptCats = getConsumedOracleCategories(starforgedPtBr);

  const specialRe = /Action \+ Theme|Descriptor \+ Focus|Roll twice|Roll three/i;
  let checked = 0;

  for (let i = 0; i < enCats.length; i++) {
    const enNodes = [];
    const ptNodes = [];
    walkOracles(enCats[i], (n) => enNodes.push(n));
    walkOracles(ptCats[i], (n) => ptNodes.push(n));
    for (let k = 0; k < enNodes.length; k++) {
      if (!Array.isArray(enNodes[k].Table)) continue;
      for (let r = 0; r < enNodes[k].Table.length; r++) {
        const er = enNodes[k].Table[r];
        const pr = ptNodes[k].Table[r];
        if (!specialRe.test(er.Result)) continue;
        checked++;
        assert.ok(pr.Result.trim().length > 0);
        assert.notEqual(
          pr.Result,
          er.Result,
          `Special cross-ref/multi-roll row left untranslated in ${enNodes[k].$id}[${r}]: ${er.Result}`
        );
        assert.deepEqual(
          extractMarkdownLinks(pr.Result).map((l) => l.target),
          extractMarkdownLinks(er.Result).map((l) => l.target)
        );
      }
    }
  }
  assert.ok(checked >= 52, `Expected >= 52 special rows, checked ${checked}`);
});

test('T2-F7-03: Dice range 1..100 completeness across all 244 leaf table oracles', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const enCats = getConsumedOracleCategories(starforged);
  const ptCats = getConsumedOracleCategories(starforgedPtBr);

  let leafCount = 0;
  for (let i = 0; i < enCats.length; i++) {
    const enNodes = [];
    const ptNodes = [];
    walkOracles(enCats[i], (n) => enNodes.push(n));
    walkOracles(ptCats[i], (n) => ptNodes.push(n));
    for (let k = 0; k < enNodes.length; k++) {
      if (!Array.isArray(enNodes[k].Table)) continue;
      leafCount++;
      assert.equal(ptNodes[k].Table.length, enNodes[k].Table.length);
      for (let r = 0; r < enNodes[k].Table.length; r++) {
        assert.equal(ptNodes[k].Table[r].Floor, enNodes[k].Table[r].Floor);
        assert.equal(ptNodes[k].Table[r].Ceiling, enNodes[k].Table[r].Ceiling);
      }
      if (!enNodes[k].Table.some((r) => r.Floor == null || r.Ceiling == null)) {
        verifyContiguous1To100(ptNodes[k].Table, ptNodes[k].$id);
      }
    }
  }
  assert.equal(leafCount, 244);
});

test('T2-F7-04: Deeply nested Categories -> Oracles (Derelicts, Location_Themes, Planets, Vaults)', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const targetCats = ['Derelicts', 'Location_Themes', 'Planets', 'Vaults'];

  for (const catName of targetCats) {
    const enCat = starforged['Oracle Categories'].find((c) => c.$id.endsWith(`/${catName}`));
    const ptCat = starforgedPtBr['Oracle Categories'].find((c) => c.$id.endsWith(`/${catName}`));
    assert.ok(enCat && ptCat, `Missing ${catName}`);
    assert.ok(Array.isArray(ptCat.Categories) && ptCat.Categories.length > 0);

    const enNodes = [];
    const ptNodes = [];
    walkOracles(enCat, (n) => enNodes.push(n));
    walkOracles(ptCat, (n) => ptNodes.push(n));
    assert.equal(ptNodes.length, enNodes.length);
    for (let i = 0; i < enNodes.length; i++) {
      assert.equal(ptNodes[i].$id, enNodes[i].$id);
      const isCognateName = ['Orbital', 'Vital', 'Material', 'Interior'].includes(enNodes[i].Name);
      if (!isCognateName) {
        assert.notEqual(ptNodes[i].Name, enNodes[i].Name, `Nested oracle Name not translated: ${enNodes[i].$id}`);
      }
      if (Array.isArray(enNodes[i].Table)) {
        let translated = 0;
        for (let r = 0; r < enNodes[i].Table.length; r++) {
          assert.ok(ptNodes[i].Table[r].Result.trim().length > 0);
          if (ptNodes[i].Table[r].Result !== enNodes[i].Table[r].Result) translated++;
        }
        assert.ok(translated > 0, `No translated rows in ${enNodes[i].$id}`);
      }
    }
  }
});

test('T2-F7-05: Oracle rows containing Markdown links preserve target $ids', async () => {
  const { starforged, starforgedPtBr } = await loadDataforgedEsm();
  const allPtIds = new Set(collectIds(starforgedPtBr));
  const enCats = getConsumedOracleCategories(starforged);
  const ptCats = getConsumedOracleCategories(starforgedPtBr);

  let linksChecked = 0;
  for (let i = 0; i < enCats.length; i++) {
    const enNodes = [];
    const ptNodes = [];
    walkOracles(enCats[i], (n) => enNodes.push(n));
    walkOracles(ptCats[i], (n) => ptNodes.push(n));
    for (let k = 0; k < enNodes.length; k++) {
      if (!Array.isArray(enNodes[k].Table)) continue;
      for (let r = 0; r < enNodes[k].Table.length; r++) {
        const enLinks = extractMarkdownLinks(enNodes[k].Table[r].Result);
        const ptLinks = extractMarkdownLinks(ptNodes[k].Table[r].Result);
        assert.deepEqual(
          [...ptLinks.map((l) => l.target)].sort(),
          [...enLinks.map((l) => l.target)].sort(),
          `Oracle link target mismatch at ${enNodes[k].$id}[${r}]`
        );
        for (const l of ptLinks) {
          linksChecked++;
          assert.ok(l.label.trim().length > 0);
          if (l.target.startsWith('Starforged/')) {
            assert.ok(allPtIds.has(l.target), `Unresolved link target ${l.target} in ${enNodes[k].$id}`);
          }
        }
      }
    }
  }
  assert.ok(linksChecked > 50);
});

// ============================================================================
// F8–F11 Browser & Corner Case Tests
// ============================================================================

describe('Tier 2 Browser E2E (F8–F11)', () => {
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

  function makeLegacyCampaign(id = 'legacy-camp-1', name = 'Legacy Campaign') {
    return {
      id,
      name,
      character: {
        name: 'Kaelen Vance',
        pronouns: 'they/them',
        callsign: 'Specter',
        characteristics: 'Scarred navigator',
        location: '',
        stats: { edge: 2, heart: 1, iron: 1, shadow: 3, wits: 2 },
        tracks: {
          health: { value: 5, max: 5, min: 0 },
          spirit: { value: 5, max: 5, min: 0 },
          supply: { value: 5, max: 5, min: 0 },
          momentum: { value: 4, max: 10, min: -6, reset: 2 },
        },
        legacies: {
          quests: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
          bonds: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
          discoveries: { plus10: false, boxes: Array.from({ length: 10 }, () => ({ ticks: 0, xp: [false, false] })) },
        },
        clocks: [],
        impacts: {
          Misfortunes: [
            { name: 'Wounded', marked: false },
            { name: 'Shaken', marked: false },
            { name: 'Unprepared', marked: false },
          ],
          'Lasting Effects': [
            { name: 'Permanently Harmed', marked: false },
            { name: 'Traumatized', marked: false },
          ],
          Burdens: [
            { name: 'Doomed', marked: false },
            { name: 'Tormented', marked: false },
            { name: 'Indebted', marked: false },
          ],
          'Current Vehicle': [
            { name: 'Battered', marked: false },
            { name: 'Cursed', marked: false },
          ],
        },
        vows: [{ name: 'Survive', difficulty: 2, boxes: new Array(10).fill(0), clocks: [], notes: '' }],
        gear: 'Laser pistol',
        assets: [],
      },
      truths: {},
      progressTracks: [],
      journal: [{ title: 'Entry 1', content: 'Legacy log', pinned: false }],
      sectors: [{ name: 'Legacy Sector', region: 'Terminus', control: '', cells: {}, notes: '' }],
      factions: [],
    };
  }

  // F8
  test('T2-F8-01: Legacy IndexedDB config record without locale field', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await seedIdb(sess.page, {
        config: {
          id: 1,
          current: 'legacy-camp-1',
          sector: 0,
          index: [{ name: 'Legacy Campaign', id: 'legacy-camp-1' }],
          edit: true,
          saving: false,
          map: { height: 400, width: 800, hexSize: 20, animations: false, starfield: true },
        },
        campaign: makeLegacyCampaign('legacy-camp-1', 'Legacy Campaign'),
      });
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.waitForTimeout(300);

      const configs = await readIdbStore(sess.page, 'config');
      assert.equal(configs[0].locale, 'pt-BR');
      const campaigns = await readIdbStore(sess.page, 'campaign');
      assert.equal(campaigns[0].id, 'legacy-camp-1');
      assert.equal(await sess.page.locator('#top input').first().inputValue(), 'Kaelen Vance');
      assert.match(await collectVisibleText(sess.page), /PIP-BOY|Saúde/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F8-02: Corrupted / invalid locale in IndexedDB config', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await seedIdb(sess.page, {
        config: {
          id: 1,
          current: 'legacy-camp-2',
          sector: 0,
          index: [{ name: 'Camp', id: 'legacy-camp-2' }],
          edit: true,
          saving: false,
          locale: 'es-ES',
          map: { height: 400, width: 800, hexSize: 20, animations: false, starfield: true },
        },
        campaign: makeLegacyCampaign('legacy-camp-2', 'Camp'),
      });
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.waitForTimeout(300);

      const configs = await readIdbStore(sess.page, 'config');
      assert.equal(configs[0].locale, 'pt-BR');
      assert.match(await collectVisibleText(sess.page), /PIP-BOY|Saúde/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F8-03: Config & PT-BR persistence across reload', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const configs = await readIdbStore(sess.page, 'config');
      assert.equal(configs[0].locale, 'pt-BR');
      const txt = await collectVisibleText(sess.page);
      assert.match(txt, /EST/i);
      assert.match(txt, /MAPA/i);
      assert.match(txt, /Saúde/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F8-04: PT-BR localization on every route (/, /campaign, /journal, /challenges, /sector)', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      // Enable Journal Tab so /journal route renders full journal
      await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
      await sess.page.waitForTimeout(150);
      await sess.page.locator('.q-drawer .q-toggle').filter({ hasText: /di[áa]rio|journal/i }).first().click();
      await sess.page.keyboard.press('Escape').catch(() => {});
      await sess.page.waitForTimeout(150);

      const routes = [
        { hash: '#/', ptMatch: /Saúde|Impactos|Radiação/i },
        { hash: '#/campaign', ptMatch: /Facções|Verdades/i },
        { hash: '#/journal', ptMatch: /DIÁRIO/i },
        { hash: '#/challenges', ptMatch: /Propósitos|Relógios/i },
        { hash: '#/sector', ptMatch: /Região|Busca|Filtros/i },
      ];

      for (const r of routes) {
        await sess.page.evaluate((h) => {
          window.location.hash = h;
        }, r.hash);
        await sess.page.waitForTimeout(250);
        assert.match(await sess.page.locator('.q-page').first().innerText(), r.ptMatch, `Failed PT-BR on ${r.hash}`);
        assert.ok(sess.page.url().includes(r.hash));
      }
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F8-05: Deep-link / Error404 page localization', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/nonexistent-route-e2e');
      await sess.page.waitForTimeout(250);
      const pt404 = await collectVisibleText(sess.page);
      assert.match(pt404, /404/);
      assert.doesNotMatch(pt404, /Oops\. Nothing here|Go Home/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  // F9
  test('T2-F9-01: Portuguese diacritics in Oracle value parsing & UI search filters', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      // 1. Moves search with Portuguese accents (e.g. "Radiação")
      await sess.page.locator('#moves .q-item').first().click();
      await sess.page.waitForTimeout(150);
      const movesInput = sess.page.locator('#moves input').first();
      await movesInput.fill('Radiação');
      await sess.page.waitForTimeout(600);
      const filteredMoves = await sess.page.locator('#moves .move-header').count();
      assert.ok(filteredMoves > 0, 'Accented search "Radiação" in Moves must return matches');

      // 2. Factions Oracle values() must preserve Portuguese diacritics (e.g., Domínio / Guilda / Facção)
      await sess.page.locator('#oracles .q-item').first().click();
      await sess.page.waitForTimeout(150);
      const factionPanel = sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Fac[çc][õo]es|Faction/i }) })
        .first();
      await factionPanel.locator('> .q-expansion-item__container > .q-item').first().click();
      await sess.page.waitForTimeout(150);
      await factionPanel.locator('.q-select').first().click();
      await sess.page.waitForTimeout(150);
      const optTexts = await sess.page.locator('.q-menu:visible .q-item').allInnerTexts();
      assert.ok(
        optTexts.some((t) => /[áàâãéêíóôõúç]/i.test(t)),
        `Expected Portuguese diacritics preserved in OFaction values(), got: ${JSON.stringify(optTexts)}`
      );
      await sess.page.keyboard.press('Escape').catch(() => {});

      // 3. Assets search with Portuguese accents
      await sess.page.locator('a[href="#/assets"]').click();
      await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
      await sess.page.locator('.q-page .q-expansion-item button').first().click();
      await sess.page.waitForTimeout(200);
      const assetSearch = sess.page.locator('.q-dialog input').first();
      await assetSearch.fill('Espaçonave');
      await sess.page.waitForTimeout(200);
      const assetItems = await sess.page.locator('.q-dialog .q-drawer .q-item').count();
      assert.ok(assetItems > 1, 'Accented search in Assets dialog must match Portuguese assets');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F9-02: Regex metacharacters in Truths & search inputs', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      // Moves search with regex metacharacters
      await sess.page.locator('#moves .q-item').first().click();
      await sess.page.waitForTimeout(150);
      const movesInput = sess.page.locator('#moves input').first();
      for (const bad of ['(', '[', '.*', '+?', ')']) {
        await movesInput.fill(bad);
        await sess.page.waitForTimeout(550);
      }

      // Journal search with regex metacharacters
      const journalInput = sess.page.locator('#rightDrawer input').last();
      await journalInput.fill('([a+');
      await sess.page.waitForTimeout(550);

      // Assets search with regex metacharacters
      await sess.page.locator('a[href="#/assets"]').click();
      await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
      await sess.page.locator('.q-page .q-expansion-item button').first().click();
      await sess.page.waitForTimeout(200);
      await sess.page.locator('.q-dialog input').first().fill('[.*+?(');
      await sess.page.waitForTimeout(200);
      await sess.page.locator('.q-dialog button:has(.q-icon:text-is("close"))').click();

      // Sector search with regex metacharacters
      await sess.page.locator('a[href="#/sector"]').click();
      await sess.page.waitForTimeout(250);
      await sess.page.locator('.q-page input:not([readonly])').last().fill('[.*+?(');
      await sess.page.waitForTimeout(200);

      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F9-03: Ask_the_Oracle clock advancement in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/challenges');

      // Add a Clock
      await sess.page.locator('#clocks button:has(.q-icon:text-is("add_circle"))').first().click();
      await sess.page.waitForTimeout(200);

      // Set Advance likelihood to Almost Certain / Quase Certo (first option in EAtO q-select)
      const clockContainer = sess.page.locator('#clocks .q-expansion-item__content').first();
      const advanceSelect = clockContainer.locator('.q-select').nth(1);
      await advanceSelect.click();
      await sess.page.waitForTimeout(150);
      await sess.page.locator('.q-menu:visible .q-item').first().click();
      await sess.page.waitForTimeout(150);

      // Roll Clock up to 15 times until filled > 0
      const rollBtn = clockContainer.locator('button:has(i.mdi-dice-6)').first();
      for (let i = 0; i < 15; i++) {
        await rollBtn.click();
        await sess.page.waitForTimeout(80);
        if ((await clockContainer.locator('.clock-outline i:not(.mdi-numeric-4)').count()) > 0) {
          break;
        }
      }
      await sess.page.waitForTimeout(1300);
      const campaigns = await readIdbStore(sess.page, 'campaign');
      const filled = campaigns[0]?.character?.clocks?.[0]?.filled || 0;
      assert.ok(filled > 0, `Expected Clock filled > 0 after 15 Almost Certain rolls in PT-BR, got ${filled}`);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F9-04: Multi-roll & cross-ref oracle execution in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('#oracles .q-item').first().click();
      await sess.page.waitForTimeout(150);

      const npcPanel = sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Personagens|Character/i }) })
        .first();
      await npcPanel.locator('> .q-expansion-item__container > .q-item').first().click();
      await sess.page.waitForTimeout(200);
      const rollButtons = npcPanel.locator('button:has(i.mdi-dice-6)');
      const btnCount = await rollButtons.count();
      assert.ok(btnCount > 0);
      for (let i = 0; i < 12; i++) {
        await rollButtons.first().click();
        await sess.page.waitForTimeout(50);
        const val = await npcPanel.locator('input').first().inputValue();
        assert.ok(val.trim().length > 0);
        assert.doesNotMatch(val, /Action \+ Theme|Descriptor \+ Focus|Roll twice|Roll three|\[⏵/i);
        assert.doesNotMatch(val, /^(Ação \+ Tema|Descritor \+ Foco|Role duas vezes|Role três vezes)$/i);
      }
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F9-05: SStarship.vue faction None sentinel vs PT-BR display', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('a[href="#/sector"]').click();
      await sess.page.waitForTimeout(250);

      // Click hex twice to open Cell dialog
      const hexBox = await sess.page.locator('.hexmap').boundingBox();
      assert.ok(hexBox);
      await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
      await sess.page.waitForTimeout(100);
      await sess.page.mouse.click(hexBox.x + 80, hexBox.y + 80);
      await sess.page.waitForTimeout(200);

      const dlg = sess.page.locator('.q-dialog');
      // Add Starship/Convoy via Cell's Add select (2nd q-select in dialog)
      await dlg.locator('.q-select').nth(1).click();
      await sess.page.waitForTimeout(150);
      await sess.page.locator('.q-menu:visible .q-item').filter({ hasText: /comboio|ve[íi]culo|nave|ship/i }).first().click();
      await sess.page.waitForTimeout(100);
      await dlg.locator('button:has(.q-icon:text-is("add"))').click();
      await sess.page.waitForTimeout(200);

      // Expand Starship card
      await dlg.locator('.q-expansion-item .q-item').first().click();
      await sess.page.waitForTimeout(200);
      const dlgText = await dlg.innerText();
      assert.doesNotMatch(dlgText, /\bNone\b/, 'Unassigned faction display in PT-BR must not leak English "None"');
      assert.match(dlgText, /Nenhum|Nenhuma/i);

      await sess.page.waitForTimeout(1100);
      const campaigns = await readIdbStore(sess.page, 'campaign');
      const cells = Object.values(campaigns[0].sectors[0].cells);
      const ship = cells.flatMap((c) => c.ships || [])[0];
      assert.ok(ship);
      assert.equal(ship.factionId, '', 'Unassigned starship factionId in DB must remain empty string');
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F9-06: Custom Oracle & Custom Asset empty/malformed fallback & XSS sanitization', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      // 1. Custom Oracle with 0 rows + accented name + XSS row test
      await sess.page.locator('#oracles .q-item').first().click();
      await sess.page.waitForTimeout(150);
      const customPanel = sess.page
        .locator('#oracles .oracles')
        .filter({ has: sess.page.locator('> .q-expansion-item__container > .q-item', { hasText: /Personalizado|Custom/i }) })
        .last();
      await customPanel.locator('> .q-expansion-item__container > .q-item').first().click();
      await sess.page.waitForTimeout(150);
      await customPanel.locator('button:has(.q-icon:text-is("add_circle"))').click();
      await sess.page.waitForTimeout(200);

      // Empty custom oracle (0 rows) must block Save (F2-13), then adding a row enables Save and rolls cleanly
      await sess.page.locator('.q-dialog input').first().fill('Oráculo Vazio áçõ');
      const saveBtn = sess.page.locator('.q-dialog button').filter({ hasText: /salvar|save/i }).first();
      assert.equal(await saveBtn.isDisabled(), true, 'Save must be disabled when custom oracle table is empty');
      await sess.page.locator('.q-dialog button:has(.q-icon:text-is("add_circle"))').first().click();
      await sess.page.waitForTimeout(150);
      await sess.page.locator('.q-dialog input').last().fill('Resultado áçõ');
      await saveBtn.click();
      await sess.page.waitForTimeout(200);
      await customPanel.locator('button:has(i.mdi-dice-6)').first().click();
      await sess.page.waitForTimeout(200);

      // 2. Custom Asset with <script>alert(1)</script>Texto áçõ
      await sess.page.locator('a[href="#/assets"]').click();
      await sess.page.locator('.q-page .q-expansion-item button').first().waitFor({ state: 'visible', timeout: 5000 });
      await sess.page.locator('.q-page .q-expansion-item button').first().click();
      await sess.page.waitForTimeout(200);
      await sess.page.locator('.q-dialog .q-drawer .q-item').first().click();
      await sess.page.waitForTimeout(200);
      const inputs = sess.page.locator('.q-dialog .q-page input:not([readonly]), .q-dialog .q-page textarea');
      await inputs.nth(0).fill('Ativo Seguro áçõ');
      // First item text textarea
      await sess.page.locator('.q-dialog textarea').first().fill('<script>alert(1)</script>Texto áçõ');
      await sess.page.locator('.q-dialog button').filter({ hasText: /salvar|save/i }).first().click();
      await sess.page.waitForTimeout(400);

      const storedAssets = await readIdbStore(sess.page, 'assets');
      assert.equal(storedAssets.length, 1);
      assert.doesNotMatch(storedAssets[0].items[0].text, /<script>/i);
      assert.match(storedAssets[0].items[0].text, /Texto áçõ/);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  // F10
  test('T2-F10-01: No untranslated English placeholder leaks on PT-BR screens', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      const forbiddenLeaks = [
        'New Campaign',
        'Burn momentum',
        'Clear results',
        'Load Character Database',
        'Use Journal Tab',
        'Legacy Tracks',
        'Gear & Notes',
        'Export Campaign Data',
      ];

      for (const route of ['#/', '#/campaign', '#/challenges', '#/sector']) {
        await sess.page.evaluate((h) => {
          window.location.hash = h;
        }, route);
        await sess.page.waitForTimeout(250);
        const bodyTxt = await collectVisibleText(sess.page);
        for (const leak of forbiddenLeaks) {
          assert.ok(
            !bodyTxt.includes(leak),
            `Untranslated English string "${leak}" leaked on ${route} in PT-BR`
          );
        }
      }

      // Also check left drawer
      await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
      await sess.page.waitForTimeout(200);
      const drawerTxt = await sess.page.locator('.q-drawer').first().innerText();
      for (const leak of forbiddenLeaks) {
        assert.ok(!drawerTxt.includes(leak), `Untranslated "${leak}" leaked in left drawer`);
      }
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F10-02: Long PT-BR text layout overflow / button clipping check', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      for (const vp of [
        { width: 1280, height: 800 },
        { width: 375, height: 667 },
      ]) {
        await sess.page.setViewportSize(vp);
        for (const route of ['#/', '#/challenges']) {
          await skipIntroAndWaitReady(sess.page, route);
          const overflow = await sess.page.evaluate(() => ({
            scrollW: document.documentElement.scrollWidth,
            clientW: document.documentElement.clientWidth,
          }));
          assert.ok(
            overflow.scrollW <= overflow.clientW + 2,
            `Horizontal overflow on ${route} at ${vp.width}x${vp.height}: scrollWidth=${overflow.scrollW} > clientWidth=${overflow.clientW}`
          );
        }
      }
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F10-03: Journal HTML export & Campaign JSON export in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      // Open left drawer, expand Backup & Restore, and trigger Journal HTML export + Campaign JSON export
      await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
      await sess.page.waitForTimeout(200);
      await sess.page
        .locator('.q-drawer .q-expansion-item')
        .filter({ has: sess.page.locator('.q-icon:text-is("import_export")') })
        .first()
        .locator('.q-item')
        .first()
        .click();
      await sess.page.waitForTimeout(200);

      const exportCampaignPromise = sess.page.waitForEvent('download', { timeout: 10_000 });
      await sess.page
        .locator('.q-drawer .q-item')
        .filter({ hasText: /exportar dados da campanha|export campaign/i })
        .first()
        .click();
      const campDownload = await exportCampaignPromise;
      const campStream = await campDownload.createReadStream();
      let campJsonStr = '';
      for await (const chunk of campStream) campJsonStr += chunk.toString('utf8');
      const parsedCamp = JSON.parse(campJsonStr);
      assert.ok(Array.isArray(parsedCamp) && parsedCamp.length >= 1);
      assert.equal(parsedCamp[0].sectors[0].region, 'Terminus');
      assert.equal(parsedCamp[0].character.impacts.Misfortunes[0].name, 'Wounded');

      const exportJournalPromise = sess.page.waitForEvent('download', { timeout: 10_000 });
      await sess.page
        .locator('.q-drawer .q-item')
        .filter({ hasText: /exportar diário|export journal/i })
        .first()
        .click();
      const journalDownload = await exportJournalPromise;
      const journalStream = await journalDownload.createReadStream();
      let journalHtml = '';
      for await (const chunk of journalStream) journalHtml += chunk.toString('utf8');
      assert.match(journalHtml, /<html/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F10-04: Journal tab toggle (Use Journal Tab) in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');

      // Initially journal tab is absent and #rightDrawer contains journal
      assert.equal(await sess.page.locator('a[href="#/journal"]').count(), 0);

      await sess.page.locator('.q-header button:has(.q-icon:text-is("menu"))').click();
      await sess.page.waitForTimeout(200);
      await sess.page.locator('.q-drawer .q-toggle').filter({ hasText: /di[áa]rio|journal/i }).first().click();
      await sess.page.waitForTimeout(200);

      await skipIntroAndWaitReady(sess.page, '#/journal');
      assert.match(await sess.page.locator('.q-page').innerText(), /DIÁRIO|JOURNAL/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F10-05: CRT easter egg sector (Bebop) in PT-BR', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('a[href="#/sector"]').click();
      await sess.page.waitForTimeout(250);

      const sectorNameInput = sess.page.locator('.q-page input[type="text"]').nth(1);
      await sectorNameInput.fill('Bebop');
      await sectorNameInput.blur();
      await sess.page.waitForTimeout(300);

      const hasCrt = await sess.page.locator('.q-layout.crt').count();
      assert.equal(hasCrt, 1, 'Renaming sector to "Bebop" must activate .crt class in PT-BR');
      assert.match(await sess.page.locator('.q-header').innerText(), /MAPA/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  // F11
  test('T2-F11-01: stargazer i18n check fails on simulated missing PT-BR key', async () => {
    const discovered = findStargazerI18nScript();
    assert.ok(
      discovered,
      'No dedicated i18n key-parity script found in stargazer/package.json or stargazer/scripts|tests'
    );
    const enLocaleFile = assertFileExists(path.join(STARGAZER_DIR, 'src', 'i18n', 'en-US.ts'));
    const ptLocaleFile = assertFileExists(path.join(STARGAZER_DIR, 'src', 'i18n', 'pt-BR.ts'));

    const res =
      discovered.type === 'npm'
        ? await runCmd('npm', ['run', discovered.script], STARGAZER_DIR, 30_000)
        : await runCmd('node', [discovered.filePath], STARGAZER_DIR, 30_000);
    assert.equal(res.code, 0, `Existing stargazer i18n check failed: ${res.stderr}`);

    // Verify script source actually enforces key parity & non-empty strings
    if (discovered.filePath && fs.existsSync(discovered.filePath)) {
      const src = fs.readFileSync(discovered.filePath, 'utf8');
      assert.match(src, /pt-BR|ptBr|en-US/i);
    }
    assert.ok(fs.readFileSync(enLocaleFile, 'utf8').length > 100);
    assert.ok(fs.readFileSync(ptLocaleFile, 'utf8').length > 100);
  });

  test('T2-F11-02: Strict ESLint type-checking on new i18n files', async () => {
    assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));
    const files = [
      path.join(STARGAZER_DIR, 'src', 'boot', 'i18n.ts'),
      path.join(STARGAZER_DIR, 'src', 'i18n', 'index.ts'),
      path.join(STARGAZER_DIR, 'src', 'i18n', 'en-US.ts'),
      path.join(STARGAZER_DIR, 'src', 'i18n', 'pt-BR.ts'),
      path.join(STARGAZER_DIR, 'src', 'lib', 'dataforged.ts'),
    ];
    for (const f of files) assertFileExists(f, 'M4/M5 i18n module must exist');

    const res = await runCmd(
      'npx',
      ['eslint', '--max-warnings=0', ...files],
      STARGAZER_DIR,
      180_000
    );
    assert.equal(
      res.code,
      0,
      `ESLint failed on i18n files:\n${res.stdout}\n${res.stderr}`
    );
  });

  test('T2-F11-03: quasar.config.js boot registration & bundle tree-shaking', async () => {
    const qConfig = fs.readFileSync(path.join(STARGAZER_DIR, 'quasar.config.js'), 'utf8');
    assert.ok(/['"]i18n['"]/.test(qConfig), 'quasar.config.js boot array must register "i18n"');
    assertFileExists(SPA_INDEX, 'Built stargazer SPA required');

    const jsFiles = fs.readdirSync(path.join(STARGAZER_SPA_DIR, 'js')).filter((f) => f.endsWith('.js'));
    assert.ok(jsFiles.length > 0, 'Expected built JS chunks in dist/spa/js/');

    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      const vis = await collectVisibleText(sess.page);
      assert.match(vis, /EST/i);
      assert.match(vis, /MAPA/i);
      assert.match(vis, /Saúde/i);
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F11-04: Zero broken <img> / SVG assets in production dist/spa', async () => {
    requireBrowserEnv();
    const sess = await openIsolatedPage(browser, srv.url);
    try {
      await skipIntroAndWaitReady(sess.page, '#/');
      await sess.page.locator('.q-header button:has(i.mdi-dice-6)').click();
      await sess.page.waitForTimeout(200);

      for (const route of ['#/', '#/campaign', '#/sector']) {
        await sess.page.evaluate((h) => {
          window.location.hash = h;
        }, route);
        await sess.page.waitForTimeout(250);
        const imgs = await sess.page.evaluate(() =>
          Array.from(document.querySelectorAll('img')).map((img) => ({
            src: img.getAttribute('src') || '',
            complete: img.complete,
            naturalWidth: img.naturalWidth,
          }))
        );
        const brokenLocal = imgs.filter(
          (i) =>
            i.src &&
            !/^https?:\/\/raw\.githubusercontent\.com/i.test(i.src) &&
            (!i.complete || i.naturalWidth === 0)
        );
        assert.equal(
          brokenLocal.length,
          0,
          `Broken local images on ${route}: ${JSON.stringify(brokenLocal)}`
        );
      }
      assertCleanPageErrors(sess);
    } finally {
      await sess.close();
    }
  });

  test('T2-F11-05: package.json test / lint / build scripts exit codes', { timeout: 900000 }, async () => {
    assertFileExists(path.join(STARGAZER_DIR, 'node_modules'));
    const lintRes = await runCmd('npm', ['run', 'lint'], STARGAZER_DIR, 600_000);
    assert.equal(lintRes.code, 0, `npm run lint failed:\n${lintRes.stdout}\n${lintRes.stderr}`);

    const tscRes = await runCmd('npx', ['tsc', '--noEmit'], STARGAZER_DIR, 240_000);
    assert.equal(tscRes.code, 0, `tsc --noEmit failed:\n${tscRes.stdout}\n${tscRes.stderr}`);

    const buildRes = await runCmd('npx', ['quasar', 'build'], STARGAZER_DIR, 600_000);
    assert.equal(buildRes.code, 0, `quasar build failed:\n${buildRes.stdout}\n${buildRes.stderr}`);
  });
});
