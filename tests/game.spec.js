const { test, expect } = require('@playwright/test');

const visibleButtons = page =>
  page.$$eval('#actions button:not([hidden])', list => list.map(b => b.getAttribute('aria-label')));
const button = (page, label) => page.locator(`#actions button[aria-label="${label}"]`);
const storage = page => page.evaluate(() => ({ ...localStorage }));

// Collect anything the page reports as broken. Every test must end with none.
async function openGame(page) {
  const problems = [];
  page.on('pageerror', e => problems.push('pageerror: ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error') problems.push('console: ' + m.text());
  });
  page.on('response', r => {
    if (r.status() >= 400) problems.push(r.status() + ' ' + r.url());
  });
  await page.goto('/');
  await expect(page.locator('#launchPanel')).toBeHidden();
  return problems;
}

// The pilot stays still, so the meteors end the run within a few seconds.
async function flyUntilCrash(page) {
  await page.keyboard.press('Enter');
  await expect(button(page, 'Pauza')).toBeVisible();
  await expect(page.locator('#live')).toHaveText(/^Konec letu/, { timeout: 90000 });
}

test('nabídka se načte bez chyb', async ({ page }) => {
  const problems = await openGame(page);
  await expect.poll(() => visibleButtons(page)).toEqual(
    expect.arrayContaining(['HRÁT', 'FREE MODE', 'Pravidla', 'Vypnout zvuk', 'Vypnout hudbu']),
  );
  expect(problems).toEqual([]);
});

test('ztlumení a hudební čip si odpovídají', async ({ page }) => {
  const problems = await openGame(page);
  await button(page, 'Vypnout zvuk').click();
  // A muted game shows the music as off, and a mouse click leaves no focus on the button.
  await expect(button(page, 'Zapnout hudbu')).toHaveAttribute('aria-pressed', 'false');
  expect(await page.evaluate(() => document.activeElement.tagName)).toBe('BODY');
  await button(page, 'Zapnout hudbu').click();
  await expect(button(page, 'Vypnout hudbu')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Vypnout zvuk')).toBeVisible();
  expect(await storage(page)).toMatchObject({ catMusic: '1', catMute: '0' });
  expect(problems).toEqual([]);
});

test('pauza zastaví hru a nepřekresluje plátno', async ({ page }) => {
  const problems = await openGame(page);
  await page.keyboard.press('Enter');
  await expect(button(page, 'Pauza')).toBeVisible();
  // The automatic fullscreen attempt must never explain itself.
  await expect(page.locator('#screenHint')).toBeHidden();
  await page.keyboard.press('KeyP');
  await expect(button(page, 'Ukončit let')).toBeVisible();
  const snapshot = () => page.evaluate(() => document.querySelector('canvas').toDataURL());
  const first = await snapshot();
  await page.waitForTimeout(500);
  expect(await snapshot()).toBe(first);
  await page.keyboard.press('KeyP');
  await expect(button(page, 'Pauza')).toBeVisible();
  expect(problems).toEqual([]);
});

test('malá změna výšky okna let nezastaví', async ({ page }) => {
  await openGame(page);
  await page.keyboard.press('Enter');
  await expect(button(page, 'Pauza')).toBeVisible();
  // The first start enters fullscreen. Leave it, then wait out the grace period after the switch.
  await expect(button(page, 'Zpět do okna (F)')).toBeVisible();
  await page.keyboard.press('KeyF');
  await expect(button(page, 'Celá obrazovka (F)')).toBeVisible();
  await page.waitForTimeout(1200);
  await page.setViewportSize({ width: 1280, height: 680 });
  await page.waitForTimeout(600);
  await expect(button(page, 'Pauza')).toBeVisible();
});

test('rekord se uloží v okamžiku pádu', async ({ page }) => {
  const problems = await openGame(page);
  await flyUntilCrash(page);
  // Read the storage right away: the end screen is still fading in.
  const saved = await storage(page);
  const score = Number((await page.locator('#live').textContent()).match(/Skóre (\d+)/)[1]);
  expect(score).toBeGreaterThan(0);
  expect(saved.spaceCatBest).toBe(String(score));
  expect(saved.catTotal).toBe(String(score));
  await expect(button(page, 'ZNOVU')).toBeVisible({ timeout: 10000 });
  expect(problems).toEqual([]);
});

test('mezerník na tlačítku udělá to, co tlačítko říká', async ({ page }) => {
  await openGame(page);
  await flyUntilCrash(page);
  await expect(button(page, 'Hlavní nabídka')).toBeVisible({ timeout: 10000 });
  await button(page, 'Hlavní nabídka').focus();
  await page.keyboard.press('Space');
  // Back in the menu, not in a new flight.
  await expect(button(page, 'HRÁT')).toBeVisible();
  await expect(button(page, 'Pauza')).toBeHidden();
});

test('záložka v pravidlech si po přepnutí nechá fokus', async ({ page }) => {
  await openGame(page);
  await button(page, 'Pravidla').focus();
  await page.keyboard.press('Enter');
  await button(page, 'Biomy').focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  expect(await page.evaluate(() => document.activeElement.getAttribute('aria-label'))).toBe('Biomy');
});

test('vyšší rekord z jiného tabu se nepřepíše nižším', async ({ page }) => {
  await openGame(page);
  // Another tab saved a better run after this page had loaded.
  await page.evaluate(() => {
    localStorage.spaceCatBest = '99999';
    localStorage.catTotal = '100000';
  });
  await flyUntilCrash(page);
  const text = await page.locator('#live').textContent();
  const score = Number(text.match(/Skóre (\d+)/)[1]);
  expect(text).not.toContain('nový rekord');
  const saved = await storage(page);
  expect(saved.spaceCatBest).toBe('99999');
  expect(saved.catTotal).toBe(String(100000 + score));
});

test('po návratu z pauzy klávesnicí mezerník nepauzuje znovu', async ({ page }) => {
  await openGame(page);
  await page.keyboard.press('Enter');
  await button(page, 'Pauza').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Ukončit let')).toBeVisible();
  await button(page, 'Zpět do hry').focus();
  await page.keyboard.press('Enter');
  await expect(button(page, 'Pauza')).toBeVisible();
  await page.keyboard.press('Space');
  await page.waitForTimeout(300);
  await expect(button(page, 'Pauza')).toBeVisible();
  await expect(button(page, 'Ukončit let')).toBeHidden();
});
