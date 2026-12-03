const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

test('emotion controls support keyboard and announce verses', async () => withPage(async page => {
    await page.locator('#start-btn').click();
    const emotion = page.locator('.emotion-card').first();
    await emotion.waitFor({ state: 'visible' });
    assert.equal(await emotion.evaluate(el => el.tagName), 'BUTTON');
    assert.equal(await emotion.locator('.emotion-icon').getAttribute('aria-hidden'), 'true');
    await emotion.focus();
    await page.keyboard.press('Enter');
    await page.locator('#verse-section.active').waitFor();
    assert.equal(await page.locator('.verse-content').getAttribute('aria-live'), 'polite');
    assert.equal(await page.locator('#event-modal').getAttribute('aria-labelledby'), 'event-modal-title');
    assert.equal(await page.locator('input[name="event-color"]').first().evaluate(el => el.labels[0].textContent.trim()), 'Azul');
}));

test('reduced motion disables continuous and entrance animation', async () => withPage(async page => {
    const style = await page.locator('#photo-deck img').evaluate(el => ({animation: getComputedStyle(el).animationName, transition: getComputedStyle(el).transitionDuration}));
    assert.equal(style.animation, 'none');
    assert.equal(style.transition, '0s');
    assert.equal(await page.locator('.text-container').evaluate(el => getComputedStyle(el).opacity), '1');
}));

test('browser history and rapid navigation keep one view and restore background', async () => withPage(async page => {
    const background = await page.locator('body').evaluate(el => getComputedStyle(el).backgroundImage);
    await page.locator('#start-btn').click();
    await page.locator('.emotion-card').first().waitFor({ state: 'visible' });
    await page.locator('.emotion-card').first().click();
    await page.locator('#verse-section.active').waitFor();
    await page.goBack();
    await page.locator('#emotions-section.active').waitFor();
    assert.equal(await page.locator('body').evaluate(el => getComputedStyle(el).backgroundImage), background);
    await page.locator('#open-schedule-btn').click();
    await page.locator('#schedule-section.active').waitFor();
    await page.locator('#home-btn-schedule').click();
    await page.locator('#welcome-section.active').waitFor();
    assert.equal(await page.locator('.view.active').count(), 1);
    assert.equal(await page.locator('.view:not(.hidden)').count(), 1);
    await page.evaluate(() => { location.hash = '#verse'; });
    await page.locator('#emotions-section.active').waitFor();
}));

test('repeated random index never repeats a verse and rapid changes settle on latest', async () => withPage(async page => {
    await page.evaluate(() => { Math.random = () => 0; });
    await page.locator('#start-btn').click();
    await page.locator('.emotion-card').first().waitFor({ state: 'visible' });
    await page.locator('.emotion-card').first().click();
    await page.locator('#verse-section.active').waitFor();
    await page.waitForFunction(() => document.querySelector('#verse-text').style.opacity === '1');
    const first = await page.locator('#verse-reference').textContent();
    await page.locator('#new-verse-btn').click();
    await page.waitForFunction(value => document.querySelector('#verse-reference').textContent !== value, first);
    const second = await page.locator('#verse-reference').textContent();
    assert.notEqual(second, first);
    await page.locator('#new-verse-btn').evaluate(el => { el.click(); el.click(); });
    await page.waitForFunction(value => document.querySelector('#verse-reference').textContent === value, second);
    assert.equal(await page.locator('#verse-reference').textContent(), second);
}));

test('dialog color choices are keyboard accessible', async () => withPage(async page => {
    await page.locator('#start-btn').click();
    await page.locator('#open-schedule-btn').click();
    await page.locator('#add-event-btn').click();
    const color = page.locator('input[name="event-color"]').first();
    await color.focus();
    assert.equal(await color.evaluate(el => document.activeElement === el), true);
    assert.notEqual(await color.evaluate(el => getComputedStyle(el).display), 'none');
}));
