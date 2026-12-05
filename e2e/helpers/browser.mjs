import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { CHROME_PATH, assertFileExists } from './paths.mjs';

const DEFAULT_TIMEOUT_MS = 15000;

function parseChromeArgs(extraArgs = []) {
  const envArgs = (process.env.E2E_CHROME_ARGS || '')
    .split(/\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return Array.from(new Set(['--disable-dev-shm-usage', ...envArgs, ...extraArgs]));
}

/**
 * Launches headless Google Chrome via playwright-core using the system Chrome binary.
 * @param {{ headless?: boolean, args?: string[], executablePath?: string }} [options]
 */
export async function launchBrowser(options = {}) {
  const executablePath = options.executablePath || CHROME_PATH;
  assertFileExists(executablePath, 'System Google Chrome binary is required for E2E tests');

  return chromium.launch({
    executablePath,
    headless: options.headless ?? true,
    args: parseChromeArgs(options.args),
  });
}

/**
 * Opens an isolated BrowserContext + Page (clean IndexedDB and localStorage per test).
 * Supports either `openIsolatedPage(baseUrl, options)` or `openIsolatedPage(browser, baseUrl, options)`.
 *
 * @param {string | import('playwright-core').Browser} baseUrlOrBrowser
 * @param {string | Record<string, any>} [maybeBaseUrlOrOptions]
 * @param {Record<string, any>} [maybeOptions]
 */
export async function openIsolatedPage(baseUrlOrBrowser, maybeBaseUrlOrOptions, maybeOptions = {}) {
  let browser = null;
  let ownsBrowser = false;
  let baseUrl = '';
  let options = {};

  if (typeof baseUrlOrBrowser === 'string') {
    baseUrl = baseUrlOrBrowser;
    options = (typeof maybeBaseUrlOrOptions === 'object' && maybeBaseUrlOrOptions) || {};
  } else {
    browser = baseUrlOrBrowser;
    baseUrl = typeof maybeBaseUrlOrOptions === 'string' ? maybeBaseUrlOrOptions : '';
    options = maybeOptions || {};
  }

  if (!browser) {
    if (options.browser) {
      browser = options.browser;
    } else {
      browser = await launchBrowser(options.launchOptions);
      ownsBrowser = true;
    }
  }

  const context = await browser.newContext(options.contextOptions || {});
  const page = await context.newPage();
  page._e2eBaseUrl = baseUrl.replace(/\/+$/, '');

  const consoleErrors = [];
  const pageErrors = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });

  page.on('pageerror', (err) => {
    pageErrors.push(err instanceof Error ? `${err.name}: ${err.message}` : String(err));
  });

  if (options.navigate === true && page._e2eBaseUrl) {
    await page.goto(page._e2eBaseUrl, { waitUntil: 'domcontentloaded' });
  }

  const close = async () => {
    await context.close().catch(() => {});
    if (ownsBrowser) {
      await browser.close().catch(() => {});
    }
  };

  return {
    browser,
    context,
    page,
    consoleErrors,
    pageErrors,
    close,
  };
}

/**
 * Navigates to `${baseUrl}/${routeHash}` (supporting hash routes like `#/`), clicks the
 * `App.vue` intro screen (`skipIntro`) if visible, and waits for `.q-layout` / router view ready.
 *
 * Supports `skipIntroAndWaitReady(page, routeHash)` or `skipIntroAndWaitReady(page, baseUrl, routeHash)`.
 *
 * @param {import('playwright-core').Page} page
 * @param {string} [routeOrBaseUrl='#/']
 * @param {string} [maybeRouteHash]
 */
export async function skipIntroAndWaitReady(page, routeOrBaseUrl = '#/', maybeRouteHash) {
  let targetUrl;
  if (typeof maybeRouteHash === 'string') {
    const base = routeOrBaseUrl.replace(/\/+$/, '');
    const hash = maybeRouteHash.startsWith('#')
      ? maybeRouteHash
      : `#/${maybeRouteHash.replace(/^\/+/, '')}`;
    targetUrl = `${base}/${hash}`;
  } else if (/^https?:\/\//i.test(routeOrBaseUrl)) {
    targetUrl = routeOrBaseUrl;
  } else {
    const base = (page._e2eBaseUrl || '').replace(/\/+$/, '');
    if (!base) {
      throw new Error('skipIntroAndWaitReady requires page._e2eBaseUrl (via openIsolatedPage) or a full URL');
    }
    const hash = routeOrBaseUrl.startsWith('#')
      ? routeOrBaseUrl
      : `#/${routeOrBaseUrl.replace(/^\/+/, '')}`;
    targetUrl = `${base}/${hash}`;
  }

  await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });

  const deadline = Date.now() + DEFAULT_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const layoutVisible = await page.locator('.q-layout, .fullscreen').first().isVisible().catch(() => false);
    if (layoutVisible) {
      break;
    }

    const intro = page.locator('div.crt, #q-app > div > div').first();
    if (await intro.isVisible().catch(() => false)) {
      await page.mouse.move(10, 10).catch(() => {});
      await intro.click({ force: true }).catch(() => {});
    }

    await page.waitForTimeout(100);
  }

  await page.locator('.q-layout, .fullscreen').first().waitFor({ state: 'visible', timeout: 5000 });
  if (await page.locator('.q-layout').first().isVisible().catch(() => false)) {
    await page.locator('.q-page-container').first().waitFor({ state: 'visible', timeout: 5000 });
  }
  await page.mouse.move(10, 10).catch(() => {});
  await page.waitForTimeout(100);
}

async function ensureOriginReadyForIdb(page, baseUrl) {
  const originBase = (baseUrl || page._e2eBaseUrl || '').replace(/\/+$/, '');
  const currentUrl = page.url();
  if (originBase && (!currentUrl || currentUrl === 'about:blank' || !currentUrl.startsWith(originBase))) {
    const seedUrl = `${originBase}/__e2e_idb_seed__.html`;
    const handler = async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html; charset=utf-8',
        body: '<!doctype html><html><head><meta charset="utf-8"><link rel="icon" href="data:,"></head><body>idb-seed</body></html>',
      });
    };
    await page.route(seedUrl, handler);
    try {
      await page.goto(seedUrl, { waitUntil: 'domcontentloaded' });
    } finally {
      await page.unroute(seedUrl, handler);
    }
  }
}

/**
 * Reads all records from a store in `WasteforgedDB` via `window.indexedDB.open('WasteforgedDB')`.
 *
 * @param {import('playwright-core').Page} page
 * @param {'config' | 'campaign' | 'assets' | 'oracles'} storeName
 * @returns {Promise<any[]>}
 */
export async function readIdbStore(page, storeName) {
  return page.evaluate(async (targetStore) => {
    if (typeof indexedDB.databases === 'function') {
      const dbs = await indexedDB.databases();
      const existing = dbs.find((d) => d.name === 'WasteforgedDB');
      if (!existing) {
        return [];
      }
    }

    return new Promise((resolve, reject) => {
      let abortedBecauseMissing = false;
      const req = indexedDB.open('WasteforgedDB');
      req.onerror = () => {
        if (abortedBecauseMissing) {
          resolve([]);
          return;
        }
        reject(req.error || new Error('Failed to open WasteforgedDB'));
      };
      req.onupgradeneeded = () => {
        // DB did not exist prior to read; abort creation so we don't leave an empty DB behind.
        abortedBecauseMissing = true;
        if (req.transaction) {
          req.transaction.abort();
        }
      };
      req.onsuccess = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(targetStore)) {
          db.close();
          resolve([]);
          return;
        }
        const tx = db.transaction(targetStore, 'readonly');
        const store = tx.objectStore(targetStore);
        const getAllReq = store.getAll();
        getAllReq.onerror = () => {
          db.close();
          reject(getAllReq.error || new Error(`Failed to read store ${targetStore}`));
        };
        getAllReq.onsuccess = () => {
          const rows = getAllReq.result || [];
          db.close();
          resolve(rows);
        };
      };
    });
  }, storeName);
}

/**
 * Seeds records into `WasteforgedDB` (`config`, `campaign`, `assets`, `oracles`) via `window.indexedDB`.
 * Works both pre-boot (before navigating to the SPA) and post-boot (before reloading).
 *
 * @param {import('playwright-core').Page} page
 * @param {{ config?: any | any[], campaign?: any | any[], assets?: any | any[], oracles?: any | any[] }} records
 * @param {{ baseUrl?: string, clear?: boolean }} [options]
 */
export async function seedIdb(page, records, options = {}) {
  await ensureOriginReadyForIdb(page, options.baseUrl);

  await page.evaluate(
    async ({ payload, clearExisting }) => {
      const STORE_KEYS = {
        config: 'id',
        campaign: 'id',
        assets: 'id',
        oracles: '$id',
      };

      const dbs = typeof indexedDB.databases === 'function' ? await indexedDB.databases() : [];
      const existing = dbs.find((d) => d.name === 'WasteforgedDB');
      // Dexie v2 uses IndexedDB version 20 (version * 10).
      let targetVersion = existing && existing.version ? existing.version : 20;

      const openDb = (version) =>
        new Promise((resolve, reject) => {
          const req = version !== undefined
            ? indexedDB.open('WasteforgedDB', version)
            : indexedDB.open('WasteforgedDB');

          req.onupgradeneeded = () => {
            const db = req.result;
            for (const [name, keyPath] of Object.entries(STORE_KEYS)) {
              if (!db.objectStoreNames.contains(name)) {
                db.createObjectStore(name, { keyPath });
              }
            }
          };

          req.onerror = () => reject(req.error || new Error('Failed to open WasteforgedDB for seeding'));
          req.onsuccess = () => resolve(req.result);
        });

      let db = await openDb(targetVersion);
      const missingStores = Object.keys(STORE_KEYS).filter((name) => !db.objectStoreNames.contains(name));
      if (missingStores.length > 0) {
        const nextVersion = Math.max(db.version + 1, 20);
        db.close();
        db = await openDb(nextVersion);
      }

      const storesToWrite = Object.entries(payload).filter(
        ([name, val]) => val !== undefined && name in STORE_KEYS
      );

      if (storesToWrite.length === 0) {
        db.close();
        return;
      }

      await new Promise((resolve, reject) => {
        const tx = db.transaction(
          storesToWrite.map(([name]) => name),
          'readwrite'
        );

        tx.oncomplete = () => {
          db.close();
          resolve();
        };
        tx.onerror = () => {
          db.close();
          reject(tx.error || new Error('IndexedDB seed transaction failed'));
        };
        tx.onabort = () => {
          db.close();
          reject(tx.error || new Error('IndexedDB seed transaction aborted'));
        };

        for (const [storeName, value] of storesToWrite) {
          const store = tx.objectStore(storeName);
          if (clearExisting) {
            store.clear();
          }
          const items = Array.isArray(value) ? value : [value];
          for (const item of items) {
            if (item !== undefined && item !== null) {
              store.put(item);
            }
          }
        }
      });
    },
    { payload: records, clearExisting: options.clear === true }
  );
}

/**
 * Opaque-box UI locale switcher supporting q-btn-toggle, q-select, q-btn + q-menu,
 * native <select>, or [data-testid="locale-switcher"] matching PT-BR / EN-US labels.
 *
 * @param {import('playwright-core').Page} page
 * @param {'en-US' | 'pt-BR' | 'en' | 'pt'} targetLocale
 */
export async function switchLocale(page, targetLocale) {
  const isPt = /^pt/i.test(targetLocale);
  const canonical = isPt ? 'pt-BR' : 'en-US';
  const targetOptionRegex = isPt
    ? /^(pt-br|pt|portugu[eê]s(\s*\(br\))?)$/i
    : /^(en-us|en|english|ingl[eê]s)$/i;
  const anyOptionContainsRegex = isPt
    ? /(pt-br|portugu[eê]s|\bpt\b)/i
    : /(en-us|english|ingl[eê]s|\ben\b)/i;

  const trySelectFromOpenMenu = async () => {
    const menu = page.locator('.q-menu:visible').last();
    if (!(await menu.isVisible().catch(() => false))) {
      return false;
    }
    const items = menu.locator('.q-item, [role="option"], button');
    const count = await items.count();
    for (let i = 0; i < count; i++) {
      const item = items.nth(i);
      const txt = (await item.innerText().catch(() => '')).trim();
      if (targetOptionRegex.test(txt) || anyOptionContainsRegex.test(txt)) {
        await item.click();
        return true;
      }
    }
    return false;
  };

  const trySwitchInside = async (rootLocator) => {
    // 1. Explicit data-testid="locale-switcher"
    const testIdEl = rootLocator.locator('[data-testid="locale-switcher"]').first();
    if (await testIdEl.isVisible().catch(() => false)) {
      const tag = await testIdEl.evaluate((el) => el.tagName.toLowerCase());
      if (tag === 'select') {
        const optionValue = await testIdEl.evaluate((el, reSource) => {
          const re = new RegExp(reSource, 'i');
          const opt = Array.from(el.options).find((o) => re.test(o.value) || re.test(o.text));
          return opt ? opt.value : null;
        }, isPt ? 'pt' : 'en');
        if (optionValue) {
          await testIdEl.selectOption(optionValue);
          return true;
        }
      }

      const innerButtons = testIdEl.locator('button, [role="radio"], [role="button"]');
      const btnCount = await innerButtons.count();
      for (let i = 0; i < btnCount; i++) {
        const btn = innerButtons.nth(i);
        const txt = (await btn.innerText().catch(() => '')).trim();
        if (targetOptionRegex.test(txt) || anyOptionContainsRegex.test(txt)) {
          await btn.click();
          return true;
        }
      }

      await testIdEl.click();
      if (await trySelectFromOpenMenu()) {
        return true;
      }
      return true;
    }

    // 2. q-btn-toggle containing EN / PT options
    const toggles = rootLocator.locator('.q-btn-toggle:visible');
    const toggleCount = await toggles.count();
    for (let i = 0; i < toggleCount; i++) {
      const toggle = toggles.nth(i);
      const fullText = (await toggle.innerText().catch(() => '')).trim();
      if (/(pt|portugu)/i.test(fullText) && /(en|english|ingl)/i.test(fullText)) {
        const btns = toggle.locator('button');
        const bCount = await btns.count();
        for (let j = 0; j < bCount; j++) {
          const btn = btns.nth(j);
          const bText = (await btn.innerText().catch(() => '')).trim();
          if (targetOptionRegex.test(bText) || anyOptionContainsRegex.test(bText)) {
            await btn.click();
            return true;
          }
        }
      }
    }

    // 3. q-select matching locale / language
    const selects = rootLocator.locator('.q-select:visible');
    const selectCount = await selects.count();
    for (let i = 0; i < selectCount; i++) {
      const sel = selects.nth(i);
      const selText = (await sel.innerText().catch(() => '')).trim();
      const aria = (await sel.getAttribute('aria-label').catch(() => '')) || '';
      if (
        /(en-us|pt-br|english|portugu|idiom|lang|lingu|locale|\ben\b|\bpt\b)/i.test(
          `${selText} ${aria}`
        )
      ) {
        await sel.click();
        if (await trySelectFromOpenMenu()) {
          return true;
        }
      }
    }

    // 4. Native <select>
    const nativeSelects = rootLocator.locator('select:visible');
    const nativeCount = await nativeSelects.count();
    for (let i = 0; i < nativeCount; i++) {
      const sel = nativeSelects.nth(i);
      const optionValue = await sel.evaluate((el, valRe) => {
        const re = new RegExp(valRe, 'i');
        const opt = Array.from(el.options).find((o) => re.test(o.value) || re.test(o.text));
        return opt ? opt.value : null;
      }, isPt ? 'pt-br|portugu' : 'en-us|english');
      if (optionValue) {
        await sel.selectOption(optionValue);
        return true;
      }
    }

    // 5. q-btn matching locale label or translate/language icon
    const buttons = rootLocator.locator('button.q-btn:visible');
    const buttonCount = await buttons.count();
    for (let i = 0; i < buttonCount; i++) {
      const btn = buttons.nth(i);
      const txt = (await btn.innerText().catch(() => '')).trim();
      const aria = (await btn.getAttribute('aria-label').catch(() => '')) || '';
      if (
        targetOptionRegex.test(txt) ||
        /(^|\s)(en-us|pt-br|portugu[eê]s|english)(\s|$)/i.test(txt) ||
        /(language|translate|idioma|locale)/i.test(`${txt} ${aria}`)
      ) {
        await btn.click();
        if (await trySelectFromOpenMenu()) {
          return true;
        }
        return true;
      }
    }

    return false;
  };

  let switched = await trySwitchInside(page.locator('body'));

  if (!switched) {
    // Try opening the left drawer if the locale switcher is placed inside it
    const menuBtn = page.locator('.q-header button:has(.q-icon:text-is("menu")), .q-header button[aria-label*="menu" i]').first();
    if (await menuBtn.isVisible().catch(() => false)) {
      await menuBtn.click();
      await page.waitForTimeout(200);
      switched = await trySwitchInside(page.locator('.q-drawer'));
    }
  }

  if (!switched) {
    throw new Error(`Could not locate a visible locale switcher UI control to switch to ${canonical}`);
  }

  await page.mouse.move(10, 10).catch(() => {});
  await page.waitForTimeout(200);
}

/**
 * Collects normalized visible text from document.body.innerText.
 * @param {import('playwright-core').Page} page
 * @returns {Promise<string>}
 */
export async function collectVisibleText(page) {
  const raw = await page.evaluate(() => (document.body ? document.body.innerText : ''));
  return raw.replace(/\s+/g, ' ').trim();
}

/**
 * Asserts that zero console.error or uncaught pageerror events occurred.
 * @param {{ consoleErrors?: string[], pageErrors?: string[] } | string[]} errors
 */
export function assertNoConsoleOrPageErrors(errors) {
  if (Array.isArray(errors)) {
    assert.equal(
      errors.length,
      0,
      `Expected zero browser errors, but observed ${errors.length}:\n${errors.join('\n')}`
    );
    return;
  }

  const consoleErrors = errors?.consoleErrors || [];
  const pageErrors = errors?.pageErrors || [];
  const combined = [
    ...consoleErrors.map((e) => `[console.error] ${e}`),
    ...pageErrors.map((e) => `[pageerror] ${e}`),
  ];

  assert.equal(
    combined.length,
    0,
    `Expected zero console/page errors, but observed ${combined.length}:\n${combined.join('\n')}`
  );
}
