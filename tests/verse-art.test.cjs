const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/aWQAAAAASUVORK5CYII=', 'base64');
function setup(requests, fail = false) {
    return async page => {
        await page.route('**/js/schedule.js', route => route.fulfill({ contentType: 'text/javascript', body: 'export function initSchedule(){} export function scrollToCurrentTime(){}' }));
        await page.route('**/assets/illustrations/devotional/*.png', route => {
            requests.push(new URL(route.request().url()).pathname);
            return fail ? route.fulfill({ status: 404, body: '' }) : route.fulfill({ contentType: 'image/png', body: png });
        });
    };
}
async function openVerse(page) {
    await page.locator('#start-btn').click();
    await page.locator('.emotion-card').first().click();
}

test('art is requested only after selecting a verse and cycles with unchanged verses', async () => {
    const requests = [];
    await withPage(async page => {
        assert.equal(await page.locator('#verse-art').isVisible(), false);
        assert.equal(await page.locator('#verse-illustration').getAttribute('src'), null);
        assert.equal(requests.length, 0);
        await page.evaluate(() => { Math.random = () => 0; });
        await openVerse(page);
        const original = await page.evaluate(async () => (await import('/js/data.js')).emotions[0].verses);
        const images = [];
        let previousReference;
        for (let i = 0; i < 12; i++) {
            await page.waitForFunction(n => document.querySelector('#verse-illustration').getAttribute('src')?.endsWith(`${String(n).padStart(2, "0")}.png`), (i % 11) + 1);
            if (i === 0) assert.equal(requests.length, 1);
            images.push(await page.locator('#verse-illustration').getAttribute('src'));
            const alt = await page.locator('#verse-illustration').getAttribute('alt');
            if (i === 4 || i === 5) assert.doesNotMatch(alt, /catita|labrador/i);
            if (i === 6 || i === 7) assert.match(alt, /labrador/i);
            if (i === 8 || i === 9) assert.match(alt, /catita/i);
            const text = await page.locator('#verse-text').textContent();
            const ref = await page.locator('#verse-reference').textContent();
            if (previousReference) assert.notEqual(ref, previousReference);
            previousReference = ref;
            assert.ok(original.some(v => `"${v.text}"` === text && v.reference === ref));
            if (i < 11) await page.locator('#new-verse-btn').click();
        }
        assert.equal(new Set(images.slice(0, 11)).size, 11);
        assert.equal(images[0], images[11]);
        assert.equal(new Set(requests).size, 11);
        assert.match(await page.locator('#verse-illustration').getAttribute('alt'), /Jesús.*labrador.*catita/i);
    }, { beforeNavigation: setup(requests) });
});

test('failed art leaves reading and actions usable', async () => {
    await withPage(async page => {
        await openVerse(page);
        await page.waitForFunction(() => document.querySelector('#verse-art').hidden);
        assert.ok((await page.locator('#verse-text').textContent()).length > 5);
        await page.locator('#new-verse-btn').click();
        await page.locator('#back-btn').click();
        assert.equal(await page.locator('#emotions-section.active').count(), 1);
    }, { beforeNavigation: setup([], true) });
});

for (const width of [375, 768, 1440]) test(`verse art layout and keyboard at ${width}px`, async () => {
    await withPage(async page => {
        await page.setViewportSize({ width, height: 900 });
        await page.locator('#start-btn').click();
        await page.locator('.emotion-card').first().focus();
        await page.keyboard.press('Enter');
        await page.locator('#verse-art').waitFor({ state: 'visible' });
        const art = await page.locator('#verse-art').boundingBox();
        const card = await page.locator('.verse-card').boundingBox();
        assert.ok(width > 900 ? art.x + art.width <= card.x + 1 : art.y + art.height <= card.y + 1);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        await page.locator('#new-verse-btn').focus();
        await page.keyboard.press('Enter');
        assert.equal(await page.locator('#new-verse-btn').evaluate(el => document.activeElement === el), true);
        assert.equal(await page.locator('.verse-content').getAttribute('aria-live'), 'polite');
    }, { beforeNavigation: setup([]) });
});
