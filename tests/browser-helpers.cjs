const fs = require('node:fs');
const path = require('node:path');

const packageDirectory = process.env.PLAYWRIGHT_MODULE_PATH || process.env.PATH
    .split(path.delimiter)
    .map(directory => path.resolve(directory, '..', 'playwright'))
    .find(directory => fs.existsSync(path.join(directory, 'package.json')));
if (!packageDirectory) throw new Error('Run with: npx --yes --package playwright --call "node --test tests/*.test.cjs"');
const { chromium } = require(packageDirectory);
const root = path.resolve(__dirname, '..');

const firebaseFixture = `
export const db = {};
export const collection = () => ({});
export const doc = (_db, _name, id) => ({ id });
const snapshot = () => ({ metadata: { fromCache: window.__fixture.mode === 'cache', hasPendingWrites: false }, forEach: fn => window.__fixture.events.forEach(event => fn({ id: event.id, data: () => ({ ...event }) })) });
let listener;
const notify = () => listener?.(snapshot());
export function onSnapshot(_ref, options, success, failure) {
    if (typeof options === 'function') { failure = success; success = options; options = {}; }
    listener = success;
    window.__fixture.serverSnapshot = () => { window.__fixture.mode = 'success'; if (options.includeMetadataChanges) notify(); };
    if (window.__fixture.mode === 'read-error') queueMicrotask(() => failure?.(new Error('Fixture permission denied')));
    else queueMicrotask(notify);
    return () => { listener = null; };
}
async function checkWrite() {
    if (window.__fixture.delayWrite) await new Promise(resolve => { window.__fixture.releaseWrite = resolve; });
    if (window.__fixture.mode === 'write-error') throw new Error('Fixture write failed');
    window.__fixture.writes++;
}
export async function addDoc(_ref, value) {
    await checkWrite(); window.__fixture.events.push({ id: 'fixture-new', ...value }); notify(); return { id: 'fixture-new' };
}
export async function updateDoc(ref, value) {
    await checkWrite(); const event = window.__fixture.events.find(event => event.id === ref.id); Object.assign(event, value); notify();
}
export async function deleteDoc(ref) {
    await checkWrite(); window.__fixture.events = window.__fixture.events.filter(event => event.id !== ref.id); notify();
}
`;

async function withPage(run, options = {}) {
    const browser = await chromium.launch({ headless: true, ...(process.platform === 'win32' ? { channel: 'msedge' } : {}) });
    try {
        const context = await browser.newContext({ viewport: { width: 375, height: 812 }, timezoneId: 'America/Argentina/Buenos_Aires', reducedMotion: 'reduce' });
        // No test may contact the production database or depend on an external SDK/font.
        await context.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.hostname !== 'bianca.test') return route.abort();
            if (url.pathname === '/js/firebase-config.js') {
                if (options.mode === 'import-error') return route.abort();
                return route.fulfill({ contentType: 'text/javascript', body: firebaseFixture });
            }
            const filename = path.resolve(root, '.' + (url.pathname === '/' ? '/index.html' : decodeURIComponent(url.pathname)));
            if (!filename.startsWith(root + path.sep) || !fs.existsSync(filename)) return route.fulfill({ status: 404, body: 'Not found' });
            const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg' };
            return route.fulfill({ contentType: types[path.extname(filename)] || 'application/octet-stream', body: fs.readFileSync(filename) });
        });
        await context.addInitScript(fixture => {
            window.__fixture = { ...fixture, writes: 0 };
            for (const [key, value] of Object.entries(fixture.storage)) localStorage.setItem(key, value);
        }, { mode: options.mode || 'success', events: options.events || [], storage: options.storage || {} });
        const page = await context.newPage();
        if (options.beforeNavigation) await options.beforeNavigation(page);
        await page.goto('http://bianca.test/', { waitUntil: 'networkidle' });
        await run(page);
    } finally {
        await browser.close();
    }
}

module.exports = { withPage };
