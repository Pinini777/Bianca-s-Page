const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

const imageSource = page => page.locator('.memory-card img').getAttribute('src');

test('latest card intent wins reverse decoding and ignores a stale failure', async () => {
    await withPage(async page => {
        await page.evaluate(() => {
            window.pendingDecodes = [];
            HTMLImageElement.prototype.decode = function () {
                return new Promise((resolve, reject) => window.pendingDecodes.push({ resolve, reject }));
            };
        });
        const card = page.locator('.memory-card');
        await card.click();
        await card.click();
        assert.equal(await page.evaluate(() => window.pendingDecodes.length), 2);
        await page.evaluate(() => window.pendingDecodes[1].resolve());
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-002'));
        await page.evaluate(() => window.pendingDecodes[0].resolve());
        await page.waitForTimeout(100);
        assert.match(await imageSource(page), /memory-002/);
        await card.click();
        await card.click();
        await page.evaluate(() => window.pendingDecodes[3].resolve());
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-004'));
        await page.evaluate(() => window.pendingDecodes[2].reject(new Error('Broken fixture image')));
        await page.waitForTimeout(100);
        assert.match(await imageSource(page), /memory-004/);
        assert.doesNotMatch(await page.locator('.photo-deck__status').innerText(), /No se pudo/);
    });
});

test('keyboard navigation preserves the deck and reduced motion cancels animations', async () => {
    await withPage(async page => {
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        const card = page.locator('.memory-card');
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-001'));
        await card.evaluate(el => el.getAnimations().forEach(animation => animation.effect.updateTiming({ duration: 10000 })));
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => document.querySelector('.memory-card').getAnimations().length === 0);
        await page.locator('header nav a[href="#schedule"]').click();
        assert.ok(await page.locator('#agenda-calendar [role="table"]').count());
        await page.locator('header nav a[href="#welcome"]').click();
        await card.focus();
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-002'));
        assert.equal(await card.evaluate(el => el.getAnimations().length), 0);
    });
});

test('initial photo requests are bounded and a broken image restores the illustration', async () => {
    let requests = 0;
    await withPage(async page => {
        assert.ok(requests <= 1, `Initial photo requests: ${requests}`);
        await page.locator('.memory-card').click();
        await page.waitForFunction(() => document.querySelector('.photo-deck__status').textContent.includes('No se pudo'));
        assert.match(await imageSource(page), /couple-light-beard-v2/);
    }, { beforeNavigation: async page => {
        page.on('request', request => { if (request.url().includes('/assets/memories/')) requests++; });
        await page.route('**/js/memories.js', route => route.fulfill({
            contentType: 'text/javascript',
            body: "export const memories = [{ src: 'assets/memories/not-found.jpg', alt: 'Recuerdo' }];"
        }));
    } });
});

test('all four real views remain reachable without Advent navigation', async () => {
    await withPage(async page => {
        assert.equal(await page.locator('#welcome-section').isVisible(), true);
        await page.locator('header nav a[href="#emotions"]').click();
        assert.equal(await page.locator('#emotions-section').isVisible(), true);
        await page.locator('.emotion-card').first().click();
        assert.equal(await page.locator('#verse-section').isVisible(), true);
        assert.notEqual(await page.locator('#verse-text').innerText(), '');
        await page.locator('header nav a[href="#schedule"]').click();
        assert.equal(await page.locator('#schedule-section').isVisible(), true);
        assert.ok(await page.locator('#agenda-calendar [role="table"]').count());
        assert.equal(await page.locator('a, button').filter({ hasText: /adviento/i }).count(), 0);
    });
});
