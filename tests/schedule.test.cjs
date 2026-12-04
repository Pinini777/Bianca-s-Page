const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');
const event = { id: 'one', title: '<img src=x onerror=alert(1)> hello', day: 1, start: '09:00', end: '10:00', color: 'blue' };
async function schedule(page) { page.setDefaultTimeout(5000); await page.locator('#start-btn').click(); await page.locator('#open-schedule-btn').click(); }

test('cached SDK snapshots stay read only until server metadata confirms them', async () => withPage(async page => {
    await schedule(page);
    await page.getByRole('tab', { name: 'Vista semanal' }).click();
    assert.equal(await page.locator('.agenda-event').count(), 1);
    assert.equal(await page.locator('#add-event-btn').isDisabled(), true);
    assert.match(await page.locator('#schedule-status').textContent(), /solo lectura/i);
    assert.equal(await page.evaluate(() => localStorage.getItem('refugio_schedule_cache')), null);
    await page.evaluate(() => window.__fixture.serverSnapshot());
    await page.waitForFunction(() => !document.querySelector('#add-event-btn').disabled);
    assert.match(await page.locator('#schedule-status').textContent(), /actualizado/i);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('refugio_schedule_cache')).length), 1);
}, { mode: 'cache', events: [event] }));

test('an older pending save never closes a newer event draft', async () => withPage(async page => {
    await schedule(page);
    await page.getByRole('tab', { name: 'Vista semanal' }).click();
    await page.locator('.agenda-event').first().click();
    await page.evaluate(() => { window.__fixture.delayWrite = true; });
    await page.locator('#event-title').fill('Saved first');
    await page.locator('#save-event-btn').click();
    await page.waitForFunction(() => typeof window.__fixture.releaseWrite === 'function');
    await page.keyboard.press('Escape');
    await page.locator('.agenda-event').nth(1).click();
    await page.locator('#event-title').fill('Unsaved second');
    await page.evaluate(() => window.__fixture.releaseWrite());
    await page.waitForFunction(() => !document.querySelector('#save-event-btn').disabled);
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
    assert.equal(await page.locator('#event-title').inputValue(), 'Unsaved second');
    assert.equal(await page.evaluate(() => window.__fixture.events[0].title), 'Saved first');
    assert.equal(await page.evaluate(() => window.__fixture.events[1].title), 'Second');
}, { events: [event, { ...event, id: 'two', title: 'Second', start: '11:00', end: '12:00' }] }));

test('an empty SDK cache preserves the last server-confirmed custom cache', async () => withPage(async page => {
    await schedule(page);
    await page.getByRole('tab', { name: 'Vista semanal' }).click();
    assert.equal(await page.locator('.agenda-event').count(), 1);
    assert.equal(await page.locator('#add-event-btn').isDisabled(), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('refugio_schedule_cache')), JSON.stringify([event]));
}, { mode: 'cache', storage: { refugio_schedule_cache: JSON.stringify([event]) } }));

test('a delayed failed save leaves a newer draft and its errors untouched', async () => withPage(async page => {
    await schedule(page);
    await page.getByRole('tab', { name: 'Vista semanal' }).click();
    await page.locator('.agenda-event').first().click();
    await page.evaluate(() => { window.__fixture.delayWrite = true; });
    await page.locator('#event-title').fill('Failed first');
    await page.locator('#save-event-btn').click();
    await page.waitForFunction(() => typeof window.__fixture.releaseWrite === 'function');
    await page.keyboard.press('Escape');
    await page.locator('.agenda-event').nth(1).click();
    await page.locator('#event-title').fill('Unsaved second');
    await page.evaluate(() => window.__fixture.releaseWrite());
    await page.waitForFunction(() => !document.querySelector('#save-event-btn').disabled);
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
    assert.equal(await page.locator('#event-title').inputValue(), 'Unsaved second');
    assert.equal(await page.locator('#event-error').textContent(), '');
    assert.equal(await page.evaluate(() => window.__fixture.events[0].title), event.title);
    assert.equal(await page.evaluate(() => window.__fixture.writes), 0);
}, { mode: 'write-error', events: [event, { ...event, id: 'two', title: 'Second', start: '11:00', end: '12:00' }] }));

test('mobile edit dialog can be cancelled by touch after keyboard activation', async () => withPage(async page => {
    await schedule(page);
    await page.getByRole('tab', { name: 'Vista semanal' }).click();
    await page.locator('.agenda-event').focus();
    await page.keyboard.press('Enter');
    await page.locator('#cancel-event-btn').click({ timeout: 2000 });
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), false);
    assert.equal(await page.evaluate(() => window.__fixture.writes), 0);
}, { events: [event] }));

test('event text is inert and cards are keyboard accessible in both views', async () => withPage(async page => {
    await schedule(page); await page.getByRole('tab', { name: 'Vista semanal' }).click();
    const card = page.locator('.agenda-event');
    assert.equal(await card.locator('img').count(), 0);
    assert.match(await card.textContent(), /<img/);
    assert.equal(await card.evaluate(el => el.tagName), 'BUTTON');
    await card.focus(); await page.keyboard.press('Enter');
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
    await page.keyboard.press('Escape'); await page.getByRole('tab', { name: 'Vista semanal' }).click();
    assert.equal(await card.locator('img').count(), 0);
    assert.match(await card.getAttribute('aria-label'), /09:00.*10:00/);
}, { events: [event] }));

test('read failure keeps legacy cache visible and read only', async () => withPage(async page => {
    await schedule(page); await page.getByRole('tab', { name: 'Vista semanal' }).click();
    assert.equal(await page.locator('.agenda-event').count(), 1);
    assert.match(await page.locator('#schedule-status').textContent(), /solo lectura/i);
    assert.equal(await page.locator('#add-event-btn').isDisabled(), true);
    assert.equal(await page.evaluate(() => localStorage.getItem('refugio_schedule')), JSON.stringify([event]));
    assert.equal(await page.evaluate(() => window.__fixture.writes), 0);
}, { mode: 'read-error', storage: { refugio_schedule: JSON.stringify([event]) } }));

test('import failure and corrupt storage do not prevent navigation', async () => withPage(async page => {
    await schedule(page);
    assert.match(await page.locator('#schedule-status').textContent(), /solo lectura/i);
    assert.equal(await page.locator('#add-event-btn').isDisabled(), true);
}, { mode: 'import-error', storage: { refugio_schedule_cache: '{' } }));

test('failed updates and deletes keep the form and data', async () => withPage(async page => {
    await schedule(page); await page.getByRole('tab', { name: 'Vista semanal' }).click(); await page.locator('.agenda-event').click();
    await page.locator('#event-title').fill('Changed'); await page.locator('#save-event-btn').click();
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
    assert.equal(await page.locator('#event-title').inputValue(), 'Changed');
    assert.match(await page.locator('#event-error').textContent(), /error/i);
    page.once('dialog', dialog => dialog.accept()); await page.locator('#delete-event-btn').click();
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
    assert.equal(await page.evaluate(() => window.__fixture.events[0].title), event.title);
}, { mode: 'write-error', events: [event] }));

test('successful create preserves event schema', async () => withPage(async page => {
    await schedule(page); await page.locator('#add-event-btn').click();
    await page.locator('#event-title').fill('Nueva'); await page.locator('#event-start').fill('12:00'); await page.locator('#event-end').fill('13:00');
    await page.locator('#save-event-btn').click();
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), false);
    assert.equal(await page.evaluate(() => window.__fixture.events[0].title), 'Nueva');
}));




test('retry recovers after read failure without merging legacy records', async () => withPage(async page => {
    await schedule(page);
    await page.evaluate(() => { window.__fixture.mode = 'success'; });
    await page.locator('#schedule-retry-btn').click();
    await page.waitForFunction(() => !document.querySelector('#add-event-btn').disabled);
    assert.equal(await page.evaluate(() => window.__fixture.events.length), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem('refugio_schedule')), JSON.stringify([event]));
}, { mode: 'read-error', storage: { refugio_schedule: JSON.stringify([event]) } }));

test('malformed records are skipped and reported', async () => withPage(async page => {
    await schedule(page); await page.getByRole('tab', { name: 'Vista semanal' }).click();
    assert.equal(await page.locator('.agenda-event').count(), 1);
    assert.match(await page.locator('#schedule-status').textContent(), /inválidas/);
}, { events: [event, { ...event, id: 'bad', start: '99:00' }] }));

test('late-night defaults remain valid and ordered', async () => withPage(async page => {
    await page.clock.setFixedTime(new Date('2026-12-04T02:30:00Z'));
    await schedule(page); await page.locator('#add-event-btn').click();
    assert.equal(await page.locator('#event-start').inputValue(), '23:00');
    assert.equal(await page.locator('#event-end').inputValue(), '23:59');
}));

test('failed create retains inputs', async () => withPage(async page => {
    await schedule(page); await page.locator('#add-event-btn').click();
    await page.locator('#event-title').fill('Sin perder'); await page.locator('#event-start').fill('12:00'); await page.locator('#event-end').fill('13:00');
    await page.locator('#save-event-btn').click();
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), true);
    assert.equal(await page.locator('#event-title').inputValue(), 'Sin perder');
    assert.match(await page.locator('#event-error').textContent(), /error/i);
    assert.equal(await page.evaluate(() => window.__fixture.events.length), 0);
}, { mode: 'write-error' }));

test('successful update and delete still work', async () => withPage(async page => {
    await schedule(page); await page.getByRole('tab', { name: 'Vista semanal' }).click(); await page.locator('.agenda-event').click();
    await page.locator('#event-title').fill('Actualizada'); await page.locator('#save-event-btn').click();
    assert.equal(await page.evaluate(() => window.__fixture.events[0].title), 'Actualizada');
    await page.locator('.agenda-event').click();
    page.once('dialog', dialog => dialog.accept()); await page.locator('#delete-event-btn').click();
    assert.equal(await page.evaluate(() => window.__fixture.events.length), 0);
    assert.equal(await page.locator('#event-modal').evaluate(el => el.open), false);
}, { events: [event] }));

test('current time indicator follows the visible day and week', async () => withPage(async page => {
    await schedule(page);
    assert.ok(await page.locator('#current-time').textContent());
    assert.equal(await page.locator('.agenda-now-line').count(), 1);
    await page.getByRole('button', { name: 'Siguiente' }).click();
    assert.equal(await page.locator('.agenda-now-line').count(), 0);
    await page.getByRole('tab', { name: 'Vista semanal' }).click();
    assert.equal(await page.locator('.agenda-now-line').count(), 1);
}));
