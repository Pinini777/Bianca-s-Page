const test = require('node:test');
const assert = require('node:assert/strict');
const { withPage } = require('./browser-helpers.cjs');

test('Garden navigation and real views remain usable at mobile, tablet and desktop widths', async () => {
  await withPage(async page => {
    for (const width of [375, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('http://bianca.test/#welcome');
      await page.locator('header nav a[href="#welcome"]').waitFor();
      assert.equal(await page.locator('#photo-deck img').getAttribute('src'), 'assets/illustrations/couple-light-beard-v2.png');
      for (const [link, section] of [['#emotions', '#emotions-section'], ['#schedule', '#schedule-section'], ['#welcome', '#welcome-section']]) {
        await page.locator(`header nav a[href="${link}"]`).click();
        assert.equal(await page.locator(section).isVisible(), true);
        assert.equal(await page.locator(`header nav a[href="${link}"]`).getAttribute('aria-current'), 'page');
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width} ${link}`);
      }
      await page.locator('#start-btn').click();
      assert.equal(await page.locator('.emotion-card').count(), 12);
      await page.locator('.emotion-card').first().click();
      assert.equal(await page.locator('#verse-section').isVisible(), true);
      assert.notEqual(await page.locator('#verse-text').innerText(), '');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, `${width} verse`);
      await page.locator('#back-btn').click();
      assert.equal(await page.locator('#emotions-section').isVisible(), true);
      await page.locator('header nav a[href="#schedule"]').click();
      assert.ok(await page.locator('#agenda-calendar [role="table"]').count());
      await page.getByRole('tab', { name: 'Vista semanal' }).click();
      assert.equal(await page.getByRole('tab', { name: 'Vista semanal' }).getAttribute('aria-selected'), 'true');
      await page.getByRole('tab', { name: 'Vista diaria' }).click();
      await page.locator('#add-event-btn').click();
      assert.equal(await page.locator('#event-form').isVisible(), true);
      await page.locator('#cancel-event-btn').click();
      await page.goBack();
      assert.equal(await page.locator('#emotions-section').isVisible(), true);
      assert.equal(await page.locator('a, button').filter({hasText: /adviento/i}).count(), 0);
    }
  });
});


test('brand uses a decorative heart and the verse card has no ornamental glyph', async () => {
  await withPage(async page => {
    const brand = page.getByRole('link', { name: "Mochi's Page" });
    assert.equal(await brand.locator('svg[aria-hidden="true"]').count(), 1);
    assert.equal(await brand.getAttribute('href'), '#welcome');
    await page.locator('#start-btn').click();
    await page.locator('.emotion-card').first().click();
    assert.equal(await page.locator('.verse-flower').count(), 0);
    assert.ok((await page.locator('#verse-text').textContent()).length > 0);
  });
});
