const { test } = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

test('the agenda uses the locally packaged calendar engine', async () => {
    await withPage(async page => {
        assert.equal(await page.evaluate(() => window.FullCalendar?.version), '7.1.5');
        await page.locator('header nav a[href="#schedule"]').click();
        await page.locator('.schedule-container').getByRole('tab', { name: 'Vista semanal' }).waitFor({ state: 'visible' });
        assert.equal(await page.locator('.schedule-grid-wrapper').count(), 0);
    });
});
