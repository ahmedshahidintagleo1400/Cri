import { test, expect } from '../../fixtures/hoo.fixture';
import { env, uniqueName } from '../../config/test-data';
import { SiteHooPage } from '../../pages/SiteHooPage';
import { evidence } from '../../utils/helpers';
import { classify, measureDarkness } from '../../utils/screen-analysis';
import { siteNow, windowFor } from '../../utils/time';

/**
 * End-to-end HOO check (CL-8136 + CL-8138 + CL-8141 + CL-8201), run manually in QE on 2026-12-16:
 * 1. Create a type with 0-minute on/off timing and assign it to the device.
 * 2. Site hours exclude "now"  -> moon icon shown, Preview current schedule is black.
 * 3. Site hours include "now"  -> no moon icon, preview shows content.
 * 4. Cleanup: device back to its original type, test type deleted (its site hours go with it).
 */
test.describe('HOO end-to-end: site hours drive the device', () => {
  test.skip(!env.allowWrite, 'Set HOO_ALLOW_WRITE=1: this test saves data in QE');

  test('outside hours = black + moon, inside hours = content', async (
    { page, context, customersPage, devicesPage, createdTypes },
    info,
  ) => {
    const sitePage = new SiteHooPage(page);
    const type = uniqueName('E2E');

    // 1. Customer type with exact on/off times
    await customersPage.goto();
    const modal = await customersPage.openHoo(env.customer);
    const row = await modal.addRow(type);
    await modal.setEnabled(row, true);
    const detail = await modal.expand(row);
    await modal.setTiming(detail, 'on', '0 minutes');
    await modal.setTiming(await modal.expand(row), 'off', '0 minutes');
    createdTypes.push(type);
    await modal.save();

    // Assign to the device, remembering its original type
    let dialog = await devicesPage.openEdit(env.device);
    const original = await dialog.hooValue();
    await dialog.selectHoo(type);
    await dialog.update();

    try {
      for (const state of ['outside', 'inside'] as const) {
        await test.step(`site hours ${state} now`, async () => {
          const now = siteNow(env.siteTimeZone);
          const hours = windowFor(state, now.minutes);
          await sitePage.goto();
          const site = await sitePage.openSite(env.site);
          await sitePage.selectType(site, type);
          await expect(sitePage.followDefault(site)).toBeChecked();
          await sitePage.setOpen(site, now.day, true);
          await sitePage.setTimes(site, now.day, hours.open, hours.close);
          await sitePage.save(site);
          info.annotations.push({ type: state, description: `${now.day} ${hours.open}-${hours.close}` });

          await devicesPage.open(env.device);
          if (state === 'outside') await expect(devicesPage.moonIcon(env.device)).toBeVisible();
          else await expect(devicesPage.moonIcon(env.device)).toHaveCount(0);
          await evidence(info, `HOO_E2E_${state}_status`, devicesPage.row(env.device));

          const preview = await devicesPage.openPreview(env.device);
          await preview.page.waitForTimeout(env.previewSettleMs); // no "media rendered" signal exists
          const png = await evidence(info, `HOO_E2E_${state}_preview`, preview.screen);
          await preview.page.close();

          const stats = await measureDarkness(context, png);
          info.annotations.push({ type: `${state} darkRatio`, description: stats.darkRatio.toFixed(3) });
          expect(classify(stats), `dark ratio ${stats.darkRatio.toFixed(3)}`).toBe(
            state === 'outside' ? 'black' : 'content',
          );
        });
      }
    } finally {
      // Unassign first, otherwise the type can't be deleted by the fixture.
      dialog = await devicesPage.openEdit(env.device);
      await dialog.selectHoo(original);
      await dialog.update();
    }
  });
});
