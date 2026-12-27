import { expect, test } from '@playwright/test';

const PAGES = ['/', '/ons-vlees/', '/ons-vlees/rundsvlees/', '/ons-vlees/varkensvlees/', '/ons-vlees/kalfsvlees/', '/ons-vlees/lamsvlees/', '/ons-vlees/kip-en-gevogelte/', '/ons-vlees/wild/', '/ons-vlees/gluten-en-lactosevrij-gehakt/', '/dry-aged-beef/', '/over-ons/', '/feestdagen/', '/feestdagen/opwarmingsgids/', '/contact/'];

test.use({ javaScriptEnabled: false });
test.skip(({ isMobile }) => isMobile, 'the same HTML on every device');

test('every page has its own title and description that fit in the search results', async ({ page }) => {
  const seen = new Set<string>();
  for (const path of PAGES) {
    await page.goto(path);
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute('content') ?? '';
    expect(title.length, `title of ${path}`).toBeLessThanOrEqual(65);
    expect(description.length, `description of ${path}`).toBeGreaterThanOrEqual(70);
    expect(description.length, `description of ${path}`).toBeLessThanOrEqual(165);
    seen.add(title).add(description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://quetin.be${path}`);
    await expect(page.locator('img:not([alt])')).toHaveCount(0);
  }
  expect(seen.size).toBe(PAGES.length * 2);
});

test('search engines can read the shop, its hours and the place of a page in the site', async ({ page }) => {
  await page.goto('/ons-vlees/kip-en-gevogelte/');
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').textContent() ?? '') as { '@graph': Record<string, unknown>[] };
  const find = (type: string) => data['@graph'].find((node) => node['@type'] === type);
  expect(find('Store')).toMatchObject({ telephone: '+32 11 22 32 92', address: { postalCode: '3500' } });
  expect(find('Store')?.openingHoursSpecification).toHaveLength(5);
  expect((find('BreadcrumbList')?.itemListElement as { name: string }[]).map((c) => c.name)).toEqual(['Home', 'Ons vlees', 'Kip en gevogelte']);
});

test('the holiday menu is readable without JavaScript', async ({ page }) => {
  await page.goto('/feestdagen/');
  await expect(page.getByText('Romige witloofsoep')).toBeVisible();
});
