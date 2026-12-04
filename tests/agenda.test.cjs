const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');
const day = new Date().getDay();
const events = [
    { id: 'one', title: 'Una actividad', day: String(day), start: '09:00', end: '10:30', color: 'pink' },
    { id: 'two', title: 'Otra actividad', day, start: '09:30', end: '11:00', color: 'green' }
];
async function open(page) { await page.locator('header nav a[href="#schedule"]').click(); await page.getByRole('tab', { name: 'Vista diaria' }).waitFor(); }

test('week and list views preserve the selected weekday for new activities', async () => withPage(async page => {
    await open(page);
    const today = await page.evaluate(() => new Date().getDay());
    for (const view of ['Vista semanal', 'Vista de lista']) {
        await page.getByRole('tab', { name: view }).click();
        await page.locator('#add-event-btn').click();
        assert.equal(await page.locator('#event-day').inputValue(), String(today));
        assert.equal(await page.locator('.swatch.green').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(185, 251, 192)');
        assert.equal(await page.locator('.swatch.orange').evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(255, 214, 165)');
        await page.locator('#cancel-event-btn').click();
    }
}, { beforeNavigation: page => page.clock.install({ time: new Date('2026-12-03T12:30:00-03:00') }) }));

test('overlapping recurring records remain accessible and open their original data', async () => withPage(async page => {
    await open(page);
    const cards = page.locator('.agenda-event');
    assert.equal(await cards.count(), 2);
    assert.equal(await cards.first().evaluate(el => el.tagName), 'BUTTON');
    await cards.first().focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('#event-title').inputValue(), 'Una actividad');
    assert.equal(await page.locator('#event-day').inputValue(), String(day));
    await page.keyboard.press('Escape');
    await cards.nth(1).click();
    assert.equal(await page.locator('#event-title').inputValue(), 'Otra actividad');
}, { events }));

test('responsive views and reopening stay usable without horizontal overflow', async () => withPage(async page => {
    for (const width of [320, 375, 768, 1440]) {
        await page.setViewportSize({ width, height: 812 });
        await open(page);
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.getByRole('tab', { name: 'Vista de lista' }).click();
        assert.equal(await page.getByRole('tab', { name: 'Vista de lista' }).getAttribute('aria-selected'), 'true');
        await page.locator('header nav a[href="#welcome"]').click();
    }
    await open(page);
    assert.ok(await page.locator('#agenda-views').isVisible());
}, { events }));

test('calendar library failure does not break devotional navigation', async () => {
    for (const file of ['fullcalendar.global.min.js', 'monarch.global.min.js']) {
        await withPage(async page => {
            await page.locator('header nav a[href="#schedule"]').click();
            assert.match(await page.locator('#agenda-calendar').textContent(), /No se pudo cargar/);
            await page.locator('header nav a[href="#emotions"]').click();
            assert.equal(await page.locator('#emotions-section').isVisible(), true);
        }, { beforeNavigation: page => page.route(`**/vendor/fullcalendar-7.1.5/${file}`, route => route.abort()) });
    }
});
