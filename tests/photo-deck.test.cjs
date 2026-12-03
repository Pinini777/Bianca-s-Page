const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

test('the welcome view initializes one interactive deck automatically', async () => {
    await withPage(async page => {
        assert.equal(await page.locator('#photo-deck .memory-card').count(), 1);
        assert.equal(await page.locator('#photo-deck').count(), 1);
    });
});

test('card animation follows reduced motion and is cancelled on reset', async () => {
    await withPage(async page => {
        const clickAndWait = async expected => {
            await page.locator('.memory-card').click();
            await page.waitForFunction(value => document.querySelector('.memory-card img').getAttribute('src').includes(value), expected);
        };
        await clickAndWait('memory-001');
        assert.equal(await page.locator('.memory-card').evaluate(el => el.getAnimations().length), 0);
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await clickAndWait('memory-002');
        assert.equal(await page.locator('.memory-card').evaluate(el => el.getAnimations().length), 1);
        await page.locator('.photo-deck__reset').evaluate(el => el.click());
        assert.equal(await page.locator('.memory-card').evaluate(el => el.getAnimations().length), 0);
        assert.match(await page.locator('.memory-card img').getAttribute('src'), /BIANCAPINOINICIO/);
        await clickAndWait('memory-001');
        await page.locator('.memory-card').evaluate(el => el.getAnimations().forEach(animation => animation.effect.updateTiming({ duration: 10000 })));
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.waitForFunction(() => document.querySelector('.memory-card').getAnimations().length === 0, null, { timeout: 1000 });
    });
});

test('every manifest asset is a bounded JPEG without EXIF or XMP metadata', async () => {
    const fs = require('node:fs');
    const path = require('node:path');
    const { memories } = await import('../js/memories.js');
    assert.ok(memories.length > 0);
    assert.equal(new Set(memories.map(memory => memory.src)).size, memories.length);
    for (const memory of memories) {
        assert.match(memory.src, /^assets\/memories\/memory-\d+\.jpg$/);
        const bytes = fs.readFileSync(path.join(__dirname, '..', memory.src));
        assert.equal(bytes.readUInt16BE(0), 0xffd8);
        assert.equal(bytes.includes(Buffer.from('Exif\0\0')), false, memory.src);
        assert.equal(bytes.includes(Buffer.from('http://ns.adobe.com/xap/1.0/')), false, memory.src);
        let dimensions;
        for (let offset = 2; offset < bytes.length && bytes[offset] === 0xff;) {
            const marker = bytes[offset + 1];
            if (marker === 0xda || marker === 0xd9) break;
            const length = bytes.readUInt16BE(offset + 2);
            if ([0xc0, 0xc1, 0xc2].includes(marker)) dimensions = [bytes.readUInt16BE(offset + 5), bytes.readUInt16BE(offset + 7)];
            offset += 2 + length;
        }
        assert.ok(dimensions?.every(value => value > 0 && value <= 1280), memory.src);
    }
});

async function mount(page) {
    await page.evaluate(async () => {
        const deck = await import('/js/photo-deck.js');
        deck.initPhotoDeck();
        deck.initPhotoDeck();
    });
}

test('deck advances by click and keyboard and returns to illustration', async () => {
    await withPage(async page => {
        await mount(page);
        const card = page.locator('.memory-card');
        assert.equal(await card.count(), 1);
        assert.match(await card.locator('img').getAttribute('src'), /BIANCAPINOINICIO/);
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-001'));
        await card.focus();
        await page.keyboard.press('Space');
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-002'));
        await page.getByRole('button', { name: /volver a la ilustración/i }).click();
        assert.match(await card.locator('img').getAttribute('src'), /BIANCAPINOINICIO/);
    });
});

test('a reset supersedes delayed decoding and repeated activation stays bounded', async () => {
    await withPage(async page => {
        await mount(page);
        await page.evaluate(() => {
            const original = HTMLImageElement.prototype.decode;
            HTMLImageElement.prototype.decode = function () { return new Promise(resolve => setTimeout(resolve, 300)).then(() => original.call(this)); };
            document.querySelector('.memory-card').click();
            document.querySelector('.memory-card').click();
            document.querySelector('.photo-deck__reset').click();
        });
        await page.waitForTimeout(600);
        assert.match(await page.locator('.memory-card img').getAttribute('src'), /BIANCAPINOINICIO/);
    });
});

test('two-photo fixture cycles back to illustration with bounded initial loading', async () => {
    let photos = 0;
    await withPage(async page => {
        await mount(page);
        await page.waitForTimeout(100);
        assert.ok(photos <= 1);
        const card = page.locator('.memory-card');
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-001'));
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-002'));
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('BIANCAPINOINICIO'));
        assert.match(await page.locator('.photo-deck__status').textContent(), /ilustración/i);
    }, { beforeNavigation: async page => {
        page.on('request', request => { if (request.url().includes('/assets/memories/')) photos++; });
        await page.route('**/js/memories.js', route => route.fulfill({ contentType: 'text/javascript', body: `export const memories = [{src:'assets/memories/memory-001.jpg',alt:'Recuerdo compartido 1'},{src:'assets/memories/memory-002.jpg',alt:'Recuerdo compartido 2'}];` }));
    } });
});

test('broken image returns to the illustration and announces the failure', async () => {
    await withPage(async page => {
        await mount(page);
        await page.locator('.memory-card').click();
        await page.waitForFunction(() => document.querySelector('.photo-deck__status').textContent.includes('No se pudo'));
        assert.match(await page.locator('.memory-card img').getAttribute('src'), /BIANCAPINOINICIO/);
    }, { beforeNavigation: async page => {
        await page.route('**/js/memories.js', route => route.fulfill({ contentType: 'text/javascript', body: `export const memories = [{src:'assets/memories/missing.jpg',alt:'Recuerdo'}];` }));
    } });
});
