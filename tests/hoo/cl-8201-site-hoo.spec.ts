import { test, expect } from '../../fixtures/hoo.fixture';
import { env } from '../../config/test-data';
import { SiteHooPage } from '../../pages/SiteHooPage';
import { evidence } from '../../utils/helpers';

const ID = 'CL-8201';

test.describe(`${ID} Site Hours of Operation (read-only)`, () => {
  test('S01 Sites menu has Hours of Operation and the page lists sites', async ({ page }, info) => {
    await page.goto('/Sites');
    await expect(page.locator('a[href="/HoursOfOperation"]').first()).toBeAttached();
    const site = new SiteHooPage(page);
    await site.goto();
    await expect(site.siteRow(env.site)).toBeVisible();
    await evidence(info, `${ID}_S01_page`, page);
  });

  test('S02 expanded site: type dropdown, 7 days, Follow Default ticked with timings locked', async ({ page }, info) => {
    const site = new SiteHooPage(page);
    await site.goto();
    const detail = await site.openSite(env.site);
    await expect(site.typeDropdown(detail)).toBeVisible();
    await expect(site.followDefault(detail)).toBeChecked();
    await expect(detail.getByRole('listbox').nth(1)).toHaveAttribute('aria-disabled', 'true');
    await expect(detail.getByRole('listbox').nth(2)).toHaveAttribute('aria-disabled', 'true');
    await evidence(info, `${ID}_S02_expanded`, page);
  });

  test('S03 a day marked Open without times cannot be saved', async ({ page }, info) => {
    const site = new SiteHooPage(page);
    await site.goto();
    const detail = await site.openSite(env.site);
    const closedDay = (
      await Promise.all(
        (['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const).map(async (d) => ({
          d,
          v: await site.readDay(detail, d),
        })),
      )
    ).find((x) => !x.v.isOpen && !x.v.open);
    test.skip(!closedDay, 'Every day already has hours for the default type');
    await site.setOpen(detail, closedDay!.d, true);
    await detail.getByRole('button', { name: 'Save Changes' }).click();
    await expect(site.missingTimesError()).toBeVisible();
    await evidence(info, `${ID}_S03_missing-times`, page);
    await detail.getByRole('button', { name: 'Cancel' }).click(); // nothing saved
  });
});
