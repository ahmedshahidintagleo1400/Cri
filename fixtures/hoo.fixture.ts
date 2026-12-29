import { test as base, expect } from '@playwright/test';
import { env, QA_PREFIX } from '../config/test-data';
import { CustomersPage } from '../pages/CustomersPage';
import { DevicesPage } from '../pages/DevicesPage';

type HooFixtures = {
  customersPage: CustomersPage;
  devicesPage: DevicesPage;
  /** Push every HOO type name a test creates; they're deleted after the test. */
  createdTypes: string[];
};

export const test = base.extend<HooFixtures>({
  page: async ({ page }, use) => {
    await page.goto('/Dashboard/Index');
    if (/amazoncognito/.test(page.url())) {
      throw new Error('QE session expired. Run "npm run auth", log in with 2FA, then re-run.');
    }
    await expect(
      page.getByRole('navigation').getByText(env.customer, { exact: true }),
      `Account must be "${env.customer}". Switch account and re-run "npm run auth".`,
    ).toBeVisible();
    await use(page);
  },

  customersPage: async ({ page }, use) => use(new CustomersPage(page)),
  devicesPage: async ({ page }, use) => use(new DevicesPage(page)),

  createdTypes: async ({ page }, use) => {
    const names: string[] = [];
    await use(names);
    const mine = names.filter((n) => n.startsWith(QA_PREFIX)); // never delete anything else
    if (!mine.length) return;
    const customers = new CustomersPage(page);
    await customers.goto();
    const modal = await customers.openHoo(env.customer);
    let deleted = 0;
    for (const name of mine) {
      const row = await modal.findRow(name);
      if (row) {
        await modal.trashButton(row).click();
        deleted++;
      }
    }
    if (deleted) await modal.save();
    else await modal.cancel();
  },
});

export { expect };
