import { expect, Page } from '@playwright/test';
import { HooModal } from './HooModal';

/** Customers page with the Hours of Operation column (CL-8136). */
export class CustomersPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/Customers');
    await expect(this.page.getByRole('heading', { name: 'Customers', level: 2 })).toBeVisible();
  }

  hooButtons() {
    return this.page.getByRole('button', { name: 'Hours of Operation' });
  }

  row(customer: string) {
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByRole('gridcell', { name: customer, exact: true }) });
  }

  async openHoo(customer: string): Promise<HooModal> {
    const row = this.row(customer);
    await expect(row, `"${customer}" must be visible on the Customers grid`).toBeVisible();
    await row.getByRole('button', { name: 'Hours of Operation' }).click();
    const modal = new HooModal(this.page);
    await modal.waitOpen();
    return modal;
  }

  /** Names of the customer's enabled HOO types, read from the modal (closes it again). */
  async enabledTypes(customer: string): Promise<string[]> {
    await this.goto();
    const modal = await this.openHoo(customer);
    const enabled: string[] = [];
    const count = await modal.rows.count();
    for (let i = 0; i < count; i++) {
      const row = modal.rows.nth(i);
      if (await modal.enabledBox(row).isChecked()) enabled.push(await modal.nameInput(row).inputValue());
    }
    await modal.cancel();
    return enabled;
  }
}
