const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');
const illustrationSource = 'assets/illustrations/couple-light-beard-v2.png';

test('the new beard illustration is the first card and there is no return control', async () => {
    await withPage(async page => {
        assert.equal(await page.locator('.memory-card img').getAttribute('src'), illustrationSource);
        assert.ok(await page.locator('.memory-card img').evaluate(image => image.complete && image.naturalWidth > 0));
        assert.equal(await page.getByRole('button', { name: /volver a la ilustración/i }).count(), 0);
        assert.equal(await page.locator('#photo-deck button').count(), 1);
    });
});

test('the static fallback also uses the new illustration', async () => {
    await withPage(async page => {
        assert.equal(await page.locator('#photo-deck img').getAttribute('src'), illustrationSource);
    }, { beforeNavigation: page => page.route('**/js/app.js', route => route.abort()) });
});

test('the welcome view initializes one interactive deck automatically', async () => {
    await withPage(async page => {
        assert.equal(await page.locator('#photo-deck .memory-card').count(), 1);
        assert.equal(await page.locator('#photo-deck').count(), 1);
    });
});

test('two real upcoming photos peek below the illustration without blocking the card', async () => {
    let requests = 0;
    await withPage(async page => {
        const previews = page.locator('.photo-deck__preview');
        assert.equal(await previews.count(), 2);
        assert.ok(requests <= 2, `Initial photo requests: ${requests}`);
        for (const width of [375, 1440]) {
            await page.setViewportSize({ width, height: 1000 });
            const front = await page.locator('.memory-card').boundingBox();
            for (let i = 0; i < 2; i++) {
                const preview = previews.nth(i);
                assert.match(await preview.evaluate(el => el.style.backgroundImage), new RegExp(`memory-00${i + 1}`));
                assert.equal(await preview.getAttribute('aria-hidden'), 'true');
                assert.equal(await preview.evaluate(el => getComputedStyle(el).pointerEvents), 'none');
                const behind = await preview.boundingBox();
                const exposed = behind.y + behind.height - front.y - front.height;
                assert.ok(exposed > 0 && exposed < 45, `Exposed photo edge: ${exposed}`);
            }
            assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        }
        await page.locator('.memory-card').click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-001'));
        assert.match(await previews.first().evaluate(el => el.style.backgroundImage), /memory-002/);
    }, { beforeNavigation: async page => {
        page.on('request', request => { if (request.url().includes('/assets/memories/')) requests++; });
    } });
});

test('card animation follows reduced motion', async () => {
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
        await clickAndWait('memory-003');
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
        assert.match(await card.locator('img').getAttribute('src'), /couple-light-beard-v2/);
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-001'));
        await card.focus();
        await page.keyboard.press('Space');
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-002'));
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('couple-light-beard-v2'));
        assert.match(await card.locator('img').getAttribute('src'), /couple-light-beard-v2/);
    }, { beforeNavigation: page => page.route('**/js/memories.js', route => route.fulfill({
        contentType: 'text/javascript',
        body: "export const memories = [{ src: 'assets/memories/memory-001.jpg', alt: 'Recuerdo 1' }, { src: 'assets/memories/memory-002.jpg', alt: 'Recuerdo 2' }];"
    })) });
});

test('repeated activation settles on the latest photo after delayed decoding', async () => {
    await withPage(async page => {
        await mount(page);
        await page.evaluate(() => {
            const original = HTMLImageElement.prototype.decode;
            HTMLImageElement.prototype.decode = function () { return new Promise(resolve => setTimeout(resolve, 300)).then(() => original.call(this)); };
            document.querySelector('.memory-card').click();
            document.querySelector('.memory-card').click();
            document.querySelector('.memory-card').click();
        });
        await page.waitForTimeout(600);
        assert.match(await page.locator('.memory-card img').getAttribute('src'), /memory-003/);
    });
});

test('two-photo fixture cycles back to illustration with bounded initial loading', async () => {
    let photos = 0;
    await withPage(async page => {
        await mount(page);
        await page.waitForTimeout(100);
        assert.ok(photos <= 2);
        const card = page.locator('.memory-card');
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-001'));
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('memory-002'));
        await card.click();
        await page.waitForFunction(() => document.querySelector('.memory-card img').getAttribute('src').includes('couple-light-beard-v2'));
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
        assert.match(await page.locator('.memory-card img').getAttribute('src'), /couple-light-beard-v2/);
    }, { beforeNavigation: async page => {
        await page.route('**/js/memories.js', route => route.fulfill({ contentType: 'text/javascript', body: `export const memories = [{src:'assets/memories/missing.jpg',alt:'Recuerdo'}];` }));
    } });
});
