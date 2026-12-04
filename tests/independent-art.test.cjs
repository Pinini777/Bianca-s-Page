const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

for (const width of [320, 768, 1440]) {
    test(`actual verse PNGs load on demand and remain readable at ${width}px`, async () => {
        const requests = [];
        await withPage(async page => {
            assert.equal(requests.length, 0);
            await page.locator('#start-btn').click();
            await page.locator('.emotion-card').first().click();
            await page.waitForFunction(() => {
                const image = document.querySelector('#verse-illustration');
                return image.complete && image.naturalWidth > 0;
            });
            assert.equal(requests.length, 1);
            const art = await page.locator('#verse-art').boundingBox();
            const card = await page.locator('.verse-card').boundingBox();
            assert.ok(width > 900 ? art.x + art.width <= card.x + 1 : art.y + art.height <= card.y + 1);
            const assignments = new Map();
            let priorReference = '';
            for (let i = 0; i < 12; i++) {
                const src = await page.locator('#verse-illustration').getAttribute('src');
                const reference = await page.locator('#verse-reference').textContent();
                if (priorReference) assert.notEqual(reference, priorReference);
                if (assignments.has(reference)) assert.equal(src, assignments.get(reference));
                assignments.set(reference, src);
                priorReference = reference;
                await page.locator('#new-verse-btn').click();
            }
            assert.ok(assignments.size > 1);
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        }, { beforeNavigation: async page => {
            await page.setViewportSize({ width, height: 900 });
            page.on('request', request => {
                if (/devotional\/.*\.png/.test(request.url())) requests.push(request.url());
            });
        } });
    });
}

test('a failed illustration leaves verse replacement and navigation usable', async () => {
    await withPage(async page => {
        await page.locator('#start-btn').click();
        await page.locator('.emotion-card').first().click();
        await page.waitForFunction(() => document.querySelector('#verse-art').hidden);
        const first = await page.locator('#verse-reference').textContent();
        await page.locator('#new-verse-btn').click();
        assert.notEqual(await page.locator('#verse-reference').textContent(), first);
        assert.ok((await page.locator('#verse-text').textContent()).length > 5);
        await page.locator('#back-btn').click();
        assert.equal(await page.locator('#emotions-section').isVisible(), true);
    }, { beforeNavigation: page => page.route('**/assets/illustrations/devotional/*.png', route => route.abort()) });
});
