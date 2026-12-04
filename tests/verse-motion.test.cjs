const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

async function openReading(page) {
    await page.locator('#start-btn').click();
    await page.locator('.emotion-card').first().click();
}

test('Su palabra navigation and gentle verse transitions preserve interaction', async () => {
    await withPage(async page => {
        const nav = page.locator('header nav a[href="#emotions"]');
        assert.equal(await nav.textContent(), 'Su palabra');
        await openReading(page);
        const content = page.locator('.verse-content');
        const before = await page.locator('#verse-reference').textContent();
        await page.locator('#new-verse-btn').click();
        assert.notEqual(await page.locator('#verse-reference').textContent(), before);
        assert.ok(await content.evaluate(el => el.getAnimations().some(a => a.playState === 'running')));
        await page.locator('#new-verse-btn').click();
        assert.ok(await content.evaluate(el => el.getAnimations().filter(a => a.playState === 'running').length <= 1));
        assert.equal(await page.locator('#new-verse-btn').isEnabled(), true);
    }, { beforeNavigation: page => page.emulateMedia({ reducedMotion: 'no-preference' }) });
});

test('reduced motion prevents verse transitions and preference changes cancel them', async () => {
    await withPage(async page => {
        await openReading(page);
        await page.locator('#new-verse-btn').click();
        assert.equal(await page.locator('.verse-content').evaluate(el => el.getAnimations().length), 0);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.locator('#new-verse-btn').click();
        assert.ok(await page.locator('.verse-content').evaluate(el => el.getAnimations().length > 0));
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => document.querySelector('.verse-content').getAnimations().length === 0);
        assert.ok((await page.locator('#verse-text').textContent()).length > 5);
    });
});
