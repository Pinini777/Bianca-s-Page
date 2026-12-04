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

test('each verse keeps one consistent image and all twenty-one illustrations are used', async () => {
    const requests = [];
    await withPage(async page => {
        assert.equal(await page.locator('#verse-illustration').getAttribute('src'), null);
        assert.equal(requests.length, 0);
        await openVerse(page);
        const result = await page.evaluate(async () => {
            const { emotions } = await import('/js/data.js');
            const { updateVerseArt } = await import('/js/verse-art.js');
            const refs = [...new Set(emotions.flatMap(e => e.verses.map(v => v.reference)))];
            const image = document.querySelector('#verse-illustration');
            const assignments = refs.map(ref => { updateVerseArt(ref); return [ref, image.getAttribute('src'), image.alt]; });
            const again = refs.map(ref => { updateVerseArt(ref); return image.getAttribute('src'); });
            return { assignments, again };
        });
        assert.deepEqual(result.assignments.map(a => a[1]), result.again);
        assert.equal(new Set(result.assignments.map(a => a[1])).size, 21);
        assert.ok(result.assignments.every(a => a[2].includes('Jesús')));
        const fs = require('node:fs');
        const path = require('node:path');
        for (const [, src] of result.assignments) assert.ok(fs.existsSync(path.join(__dirname, '..', src)), src);
        assert.equal(await page.locator('#verse-art-prev, #verse-art-next').count(), 0);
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
