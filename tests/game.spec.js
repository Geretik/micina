const { test, expect } = require('@playwright/test');

const visibleButtons = page =>
  page.$$eval('#actions button:not([hidden])', list => list.map(b => b.getAttribute('aria-label')));
const button = (page, label) => page.locator(`#actions button[aria-label="${label}"]`);
const storage = page => page.evaluate(() => ({ ...localStorage }));

// Collect anything the page reports as broken. Every test must end with none.
// By default the player already has a nickname, so no dialog covers the end screen.
async function openGame(page, { named = true } = {}) {
  const problems = [];
  if (named) await page.addInitScript(() => localStorage.setItem('catName', 'Tester'));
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
    expect.arrayContaining(['HRÁT', 'FREE MODE', 'Pravidla', 'Vypnout zvuk', 'Vypnout hudbu', 'Žebříček']),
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
  await expect(button(page, 'Nabídka')).toBeVisible({ timeout: 10000 });
  await button(page, 'Nabídka').focus();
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

test('první let nabídne přezdívku a skóre se zapíše do žebříčku', async ({ page, request }) => {
  const problems = await openGame(page, { named: false });
  await flyUntilCrash(page);
  const score = Number((await page.locator('#live').textContent()).match(/Skóre (\d+)/)[1]);
  // The dialog appears with the finished end screen.
  await expect(page.locator('#nameBox')).toBeVisible({ timeout: 10000 });
  // Letters that are game commands must reach the input, not the game.
  await page.locator('#nameInput').pressSequentially('  Pf wasd  ');
  await page.getByRole('button', { name: 'Uložit' }).click();
  await expect(page.locator('#nameBox')).toBeHidden();
  // The end screen replaces the leaderboard chip with the player's standing.
  await expect(page.locator('#actions button[aria-label$=". místo"]')).toBeVisible();
  const saved = await storage(page);
  expect(saved.catName).toBe('Pf wasd');
  const board = await (await request.get('/api/scores?player=' + saved.catPlayer)).json();
  expect(board.me.score).toBe(score);
  expect(board.top.find(row => row.me)).toMatchObject({ name: 'Pf wasd', score });
  // Player identifiers never leave the server.
  expect(JSON.stringify(board)).not.toContain(saved.catPlayer);
  await page.locator('#actions button[aria-label$=". místo"]').click();
  await expect(button(page, 'Změnit přezdívku')).toBeVisible();
  await button(page, 'ZPĚT').click();
  await expect(button(page, 'ZNOVU')).toBeVisible();
  expect(problems).toEqual([]);
});

test('odmítnutá přezdívka skóre neodešle a hra se neptá znovu', async ({ page, request }) => {
  await openGame(page, { named: false });
  await flyUntilCrash(page);
  await expect(page.locator('#nameBox')).toBeVisible({ timeout: 10000 });
  await page.getByRole('button', { name: 'Teď ne' }).click();
  await expect(page.locator('#nameBox')).toBeHidden();
  const { catPlayer } = await storage(page);
  expect((await (await request.get('/api/scores?player=' + catPlayer)).json()).me).toBeNull();
  await button(page, 'ZNOVU').click();
  await expect(page.locator('#live')).toHaveText('Let začíná.');
  await expect(page.locator('#live')).toHaveText(/^Konec letu/, { timeout: 90000 });
  await expect(button(page, 'ZNOVU')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('#nameBox')).toBeHidden();
});

test('free mode žádný let na serveru neotevře', async ({ page }) => {
  await openGame(page);
  const calls = [];
  page.on('request', r => {
    if (r.url().includes('/api/')) calls.push(r.url());
  });
  await button(page, 'FREE MODE').click();
  await expect(button(page, 'Pauza')).toBeVisible();
  await page.waitForTimeout(500);
  expect(calls).toEqual([]);
});

test.describe('API žebříčku', () => {
  const player = () => crypto.randomUUID();
  const token = async request => (await (await request.post('/api/run', { data: {} })).json()).token;
  const submit = (request, data) => request.post('/api/scores', { data });

  test('přijme uvěřitelný let a nechá hráči jeho nejlepší výsledek', async ({ request }) => {
    const id = player();
    const first = await submit(request, { token: await token(request), player: id, name: 'Kočka', score: 40, age: 2 });
    expect(first.status()).toBe(200);
    expect((await first.json()).me.score).toBe(40);
    const worse = await submit(request, { token: await token(request), player: id, name: 'Kočka 2', score: 10, age: 1 });
    const board = await worse.json();
    expect(board.me.score).toBe(40);
    expect(board.top.find(row => row.me).name).toBe('Kočka 2');
  });

  test('odmítne skóre, které se za danou dobu nedá nahrát', async ({ request }) => {
    const response = await submit(request, { token: await token(request), player: player(), name: 'Podvodník', score: 5000, age: 2 });
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toBe('score');
  });

  test('odmítne let delší, než kolik času opravdu uplynulo', async ({ request }) => {
    const response = await submit(request, { token: await token(request), player: player(), name: 'Podvodník', score: 100, age: 600 });
    expect(response.status()).toBe(400);
    expect((await response.json()).error).toBe('age');
  });

  test('odmítne podvržený token, špatné jméno i špatný identifikátor', async ({ request }) => {
    const good = await token(request);
    const forged = good.slice(0, -2) + (good.endsWith('AA') ? 'BB' : 'AA');
    expect((await submit(request, { token: forged, player: player(), name: 'Kočka', score: 1, age: 1 })).status()).toBe(400);
    expect((await submit(request, { token: good, player: player(), name: ' a ', score: 1, age: 1 })).status()).toBe(400);
    expect((await submit(request, { token: good, player: 'nikdo', name: 'Kočka', score: 1, age: 1 })).status()).toBe(400);
  });

  test('přejmenování bez letu nikoho do žebříčku nepřidá', async ({ request }) => {
    const id = player();
    const response = await submit(request, { player: id, name: 'Duch' });
    expect(response.status()).toBe(200);
    expect((await response.json()).me).toBeNull();
  });
});
