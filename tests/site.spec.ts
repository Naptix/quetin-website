import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/ons-vlees/', '/ons-vlees/rundsvlees/', '/dry-aged-beef/', '/over-ons/', '/feestdagen/', '/feestdagen/opwarmingsgids/', '/contact/', '/algemene-voorwaarden/', '/privacy/'];

for (const path of PAGES) {
  test(`${path} has no accessibility violations and no horizontal scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(path);
    await expect(page.locator('h1')).toHaveCount(1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test('the header shows whether the shop is open', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('[data-open-status]')).toHaveText(/open|Gesloten/);
});

test('old WordPress addresses redirect', async ({ page }) => {
  await page.goto('/rundsvlees/');
  await expect(page).toHaveURL(/\/ons-vlees\/rundsvlees\/$/);
});

test('a holiday order can be placed and shows up for the shop', async ({ page, isMobile }) => {
  await page.clock.setFixedTime('2026-12-10T10:00:00+01:00'); // while online ordering is open
  await page.goto('/feestdagen/');
  await page.getByRole('tab', { name: /Soepen/ }).click();
  await page.getByRole('button', { name: /Toevoegen/ }).first().click();
  if (isMobile) await page.getByRole('button', { name: 'Bekijk', exact: true }).click();
  await page.getByRole('button', { name: 'Afhaling kiezen' }).click();
  await page.getByRole('radio', { name: /31\/12/ }).click();
  await page.getByRole('radio', { name: /Winkel/ }).click();
  await page.getByLabel(/Naam/).fill('Test Klant');
  await page.getByLabel(/Telefoon/).fill('0470 12 34 56');
  await page.getByLabel(/E-mail/).fill('test@example.com');
  await page.getByRole('button', { name: 'Bestelling plaatsen' }).click();
  await expect(page.getByRole('dialog')).toContainText('Q-');
  await page.goto('/beheer/');
  await expect(page.getByText('Test Klant')).toBeVisible();
});
