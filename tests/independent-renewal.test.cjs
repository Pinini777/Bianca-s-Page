const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

const clock = new Date('2026-12-03T12:30:00-03:00');
const events = [
    { id: 'a', title: 'Desayuno familiar', day: '4', start: '10:00', end: '11:00', color: 'pink' },
    { id: 'b', title: 'Clase de música', day: 4, start: '10:30', end: '11:30', color: 'green' }
];

for (const width of [320, 375, 768, 1440]) {
    test(`initial agenda views and readable overlapping activities at ${width}px`, async () => {
        await withPage(async page => {
            await page.locator('header nav a[href="#schedule"]').click();
            const initialView = width <= 700 ? 'Vista diaria' : 'Vista semanal';
            assert.equal(await page.getByRole('tab', { name: initialView }).getAttribute('aria-selected'), 'true');
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
            for (const view of ['Vista diaria', 'Vista semanal', 'Vista de lista']) {
                await page.getByRole('tab', { name: view }).click();
                const cards = page.locator('.agenda-event');
                assert.equal(await cards.count(), 2);
                if (view === 'Vista semanal') {
                    assert.equal(await page.locator('.agenda-calendar-viewport').evaluate(el => el.scrollWidth > el.clientWidth), true);
                }
                for (let i = 0; i < 2; i++) {
                    const card = cards.nth(i);
                    assert.equal(await card.evaluate(el => el.tagName), 'BUTTON');
                    const bounds = await card.boundingBox();
                    assert.ok(bounds.width >= 44 && bounds.height >= 44, JSON.stringify({ width, view, bounds }));
                    const text = await card.evaluate(el => ({ width: el.clientWidth, fullWidth: el.scrollWidth, height: el.clientHeight, fullHeight: el.scrollHeight }));
                    assert.ok(text.fullWidth <= text.width && text.fullHeight <= text.height, JSON.stringify({ width, view, text }));
                    await card.click();
                    assert.equal(await page.locator('#event-id').inputValue(), events[i].id);
                    await page.keyboard.press('Escape');
                }
                const controls = await page.locator('#agenda-views').boundingBox();
                assert.ok(controls.x >= 0 && controls.x + controls.width <= width);
                assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
            }
            await page.getByRole('tab', { name: 'Vista diaria' }).click();
            await page.locator('.agenda-event').first().focus();
            await page.keyboard.press('Space');
            assert.equal(await page.locator('#event-id').inputValue(), 'a');
            await page.keyboard.press('Escape');
            await page.getByRole('tab', { name: 'Vista diaria' }).focus();
            await page.keyboard.press('ArrowRight');
            assert.equal(await page.getByRole('tab', { name: 'Vista semanal' }).getAttribute('aria-selected'), 'true');
            await page.keyboard.press('ArrowLeft');
            assert.equal(await page.getByRole('tab', { name: 'Vista diaria' }).getAttribute('aria-selected'), 'true');
            await page.locator('header nav a[href="#welcome"]').click();
            await page.locator('header nav a[href="#schedule"]').click();
            assert.equal(await page.locator('.agenda-event').count(), 2);
        }, { events, beforeNavigation: async page => {
            await page.setViewportSize({ width, height: 812 });
            await page.clock.install({ time: clock });
        } });
    });
}

test('cached recurring records stay read-only until server confirmation', async () => {
    await withPage(async page => {
        await page.locator('header nav a[href="#schedule"]').click();
        assert.equal(await page.locator('#add-event-btn').isDisabled(), true);
        assert.equal(await page.evaluate(() => localStorage.getItem('refugio_schedule_cache')), JSON.stringify(events));
        await page.evaluate(() => window.__fixture.serverSnapshot());
        await page.waitForFunction(() => !document.querySelector('#add-event-btn').disabled);
        assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('refugio_schedule_cache'))), events);
    }, { mode: 'cache', events, storage: { refugio_schedule_cache: JSON.stringify(events) }, beforeNavigation: page => page.clock.install({ time: clock }) });
});

const existing = { id: 'existing', title: 'Estudio', day: '4', start: '10:00', end: '11:00', color: 'blue' };

test('updating recurring data retains its document id and deleting removes that id', async () => {
    await withPage(async page => {
        await page.locator('header nav a[href="#schedule"]').click();
        await page.locator('.agenda-event').click();
        assert.equal(await page.locator('#event-id').inputValue(), 'existing');
        await page.locator('#event-title').fill('Estudio nuevo');
        await page.locator('#save-event-btn').click();
        assert.deepEqual(await page.evaluate(() => window.__fixture.events), [{ ...existing, title: 'Estudio nuevo', day: 4 }]);
        await page.locator('.agenda-event').click();
        page.once('dialog', dialog => dialog.accept());
        await page.locator('#delete-event-btn').click();
        assert.deepEqual(await page.evaluate(() => window.__fixture.events), []);
    }, { events: [existing], beforeNavigation: page => page.clock.install({ time: clock }) });
});

test('a failed write retains both the draft and the confirmed recurring record', async () => {
    await withPage(async page => {
        await page.locator('header nav a[href="#schedule"]').click();
        await page.locator('.agenda-event').click();
        await page.locator('#event-title').fill('Sin perder');
        await page.locator('#save-event-btn').click();
        assert.equal(await page.locator('#event-title').inputValue(), 'Sin perder');
        assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
        assert.deepEqual(await page.evaluate(() => window.__fixture.events), [existing]);
        assert.equal(await page.evaluate(() => window.__fixture.writes), 0);
    }, { mode: 'write-error', events: [existing], beforeNavigation: page => page.clock.install({ time: clock }) });
});
