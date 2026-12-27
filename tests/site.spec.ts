import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = ['/', '/ons-vlees/', '/ons-vlees/rundsvlees/', '/dry-aged-beef/', '/over-ons/', '/feestdagen/', '/feestdagen/opwarmingsgids/', '/contact/', '/algemene-voorwaarden/', '/privacy/'];

/** Scripts, styles and requests the page's own security rules (astro.config.mjs) refuse. */
const REFUSED = /Content Security Policy/;

for (const path of PAGES) {
  test(`${path} has no accessibility violations and no horizontal scroll`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => { if (REFUSED.test(m.text())) errors.push(m.text()); });
    // Contrast is measured on the settled page, not halfway through a fade.
    await page.emulateMedia({ reducedMotion: 'reduce' });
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

test('the header stays within the margins of the page at every width', async ({ page, isMobile }) => {
  test.skip(isMobile);
  await page.goto('/');
  for (const width of [390, 700, 1030, 1153, 1200, 1290, 1440, 1480, 1536, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const over = await page.locator('.nav .inner').evaluate((inner) => {
      const edge = inner.getBoundingClientRect().right - parseFloat(getComputedStyle(inner).paddingRight);
      return Math.max(...[...inner.querySelectorAll('a, button, p')].map((el) => el.getBoundingClientRect().right)) - edge;
    });
    expect(over, `at ${width}px`).toBeLessThan(1);
  }
});

test('the button to the holiday menu travels there instead of jumping', async ({ page }) => {
  await page.goto('/feestdagen/');
  await expect(page.locator('#kaart')).toBeAttached();
  const positions = await page.evaluate(() => new Promise<number[]>((resolve) => {
    const seen: number[] = [];
    const start = performance.now();
    document.querySelector<HTMLAnchorElement>('a[href="#kaart"]')!.click();
    const sample = () => {
      seen.push(scrollY);
      if (performance.now() - start < 1800) requestAnimationFrame(sample);
      else resolve(seen);
    };
    sample();
  }));
  expect(new Set(positions.map(Math.round)).size).toBeGreaterThan(5);
  await expect(page.locator('#kaart')).toBeInViewport();
  await expect(page).toHaveURL(/#kaart$/);
});

test('everything scrolled past becomes visible', async ({ page }) => {
  await page.goto('/');
  const height = await page.evaluate(() => document.body.scrollHeight);
  for (let y = 0; y < height; y += 300) {
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(40);
  }
  await expect(page.locator('[data-reveal]:not(.in), [data-stagger]:not(.in)')).toHaveCount(0);
});

test('old WordPress addresses redirect', async ({ page }) => {
  await page.goto('/rundsvlees/');
  await expect(page).toHaveURL(/\/ons-vlees\/rundsvlees\/$/);
});

test('a holiday order can be placed and shows up for the shop', async ({ page, isMobile }) => {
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
  await expect(page.getByRole('dialog')).toContainText('W31-2');
  await page.goto('/beheer/');
  await expect(page.getByRole('article', { name: 'Bestelling W31-2' })).toContainText('Test Klant');
});

test('the security rules let the map in, and stop scripts and connections from elsewhere', async ({ page }) => {
  await page.route('https://www.google.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'kaart' }));
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Kaart tonen' }).click();
  await expect(page.frameLocator('iframe').getByText('kaart')).toBeVisible();
  const blocked = await page.evaluate(async () => {
    const script = document.createElement('script');
    script.textContent = 'window.hacked = true';
    document.body.append(script);
    const sent = await fetch('https://example.com/').then(() => true, () => false);
    return !('hacked' in window) && !sent;
  });
  expect(blocked).toBe(true);
  await expect(page.locator('meta[http-equiv="content-security-policy"]')).toHaveAttribute('content', /connect-src 'self'/);
});
