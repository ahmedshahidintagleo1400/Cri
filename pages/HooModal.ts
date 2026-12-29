import { expect, Locator, Page } from '@playwright/test';
import { Timing, TIMING_OPTIONS } from '../config/test-data';
import { exactText } from '../utils/helpers';

/** Timing option text -> stored minutes (value of the hidden <select>), as seen in QE. */
export const TIMING_MINUTES: Record<Timing, string> = {
  '0 minutes': '0',
  '30 minutes': '30',
  '1 hour': '60',
  '1 hour 30 minutes': '90',
  '2 hours': '120',
  '2 hours 30 minutes': '150',
  '3 hours': '180',
};

/** Customers > Hours of Operation modal (CL-8136). Selectors verified in QE on 2026-12-16. */
export class HooModal {
  readonly root: Locator;
  readonly addButton: Locator;
  readonly saveButton: Locator;
  readonly cancelButton: Locator;
  /** Master rows (one per type). Detail rows hold the timing dropdowns and have no name input. */
  readonly rows: Locator;

  constructor(private readonly page: Page) {
    this.root = page.locator('#hoursOfOperationWindow');
    this.addButton = this.root.getByRole('button', { name: /Add Hours of Operation/ });
    this.saveButton = this.root.getByRole('button', { name: 'Save Changes' });
    this.cancelButton = this.root.getByRole('button', { name: 'Cancel' });
    this.rows = this.root.locator('tr').filter({ has: page.locator('input.hoo-name') });
  }

  async waitOpen() {
    await expect(this.root).toBeVisible();
  }

  nameInput(row: Locator) {
    return row.locator('input.hoo-name');
  }

  enabledBox(row: Locator) {
    return row.locator('input.hoo-enabled');
  }

  /** <a class="grid-btn delete hoo-delete" title="Delete"> */
  trashButton(row: Locator) {
    return row.locator('a.hoo-delete');
  }

  /** Inline messages shown in a row (name errors and in-use warnings). */
  rowMessages(row: Locator) {
    return row.locator('.k-tooltip-validation:not(.hidden)');
  }

  async names(): Promise<string[]> {
    return this.root.locator('input.hoo-name').evaluateAll((els) => els.map((e) => (e as HTMLInputElement).value));
  }

  async findRow(name: string): Promise<Locator | null> {
    const row = this.rows.filter({ has: this.page.locator(`input.hoo-name[value="${name.replace(/"/g, '\\"')}"]`) });
    if ((await row.count()) > 0) return row.first();
    // Value attribute isn't updated while typing, so fall back to live values.
    const count = await this.rows.count();
    for (let i = 0; i < count; i++) {
      if ((await this.nameInput(this.rows.nth(i)).inputValue()) === name) return this.rows.nth(i);
    }
    return null;
  }

  async rowByName(name: string): Promise<Locator> {
    const row = await this.findRow(name);
    if (!row) throw new Error(`HOO type "${name}" is not in the modal`);
    return row;
  }

  /** Clicks Add; new rows are appended at the bottom. */
  async addRow(name?: string): Promise<Locator> {
    const before = await this.rows.count();
    await this.addButton.click();
    await expect(this.rows).toHaveCount(before + 1);
    const row = this.rows.last();
    if (name !== undefined) {
      await this.nameInput(row).fill(name);
      await this.nameInput(row).press('Tab'); // triggers validation
    }
    return row;
  }

  /** Clicks the Enabled label. Doesn't assert the result: in-use types refuse to untick. */
  async toggleEnabled(row: Locator) {
    await row.locator('label.k-checkbox-label').click();
  }

  async setEnabled(row: Locator, on: boolean) {
    if ((await this.enabledBox(row).isChecked()) !== on) await this.toggleEnabled(row);
    await expect(this.enabledBox(row)).toBeChecked({ checked: on });
  }

  /** Expands a row and returns its detail row (holds the two timing dropdowns). */
  async expand(row: Locator): Promise<Locator> {
    const cell = row.locator('td.k-hierarchy-cell');
    if ((await cell.getAttribute('aria-expanded')) !== 'true') await cell.click();
    const detail = row.locator('xpath=following-sibling::tr[1]');
    await expect(detail.locator('select.hoo-screens-on')).toBeAttached();
    return detail;
  }

  private sel(which: 'on' | 'off') {
    return which === 'on' ? 'hoo-screens-on' : 'hoo-screens-off';
  }

  async readTiming(detail: Locator, which: 'on' | 'off'): Promise<Timing> {
    const minutes = await detail.locator(`select.${this.sel(which)}`).inputValue();
    const entry = (Object.entries(TIMING_MINUTES) as [Timing, string][]).find(([, m]) => m === minutes);
    if (!entry) throw new Error(`Unknown timing value ${minutes}`);
    return entry[0];
  }

  async timingOptions(detail: Locator, which: 'on' | 'off'): Promise<string[]> {
    return detail
      .locator(`select.${this.sel(which)} option`)
      .evaluateAll((opts) => opts.map((o) => (o as HTMLOptionElement).text.trim()));
  }

  async setTiming(detail: Locator, which: 'on' | 'off', value: Timing) {
    await detail.locator(`span.${this.sel(which)}`).click();
    await this.page.locator('[role="option"]:visible').filter({ hasText: exactText(value) }).click();
    await expect(detail.locator(`select.${this.sel(which)}`)).toHaveValue(TIMING_MINUTES[value]);
  }

  /** Colour of the trash glyph (<span class="k-icon k-i-delete">). */
  async trashColor(row: Locator): Promise<string> {
    return this.trashButton(row).locator('.k-icon').evaluate((el) => getComputedStyle(el).color);
  }

  async save() {
    await expect(this.saveButton).toBeEnabled();
    await this.saveButton.click();
    await expect(this.page.getByText('Process done successfully.')).toBeVisible();
  }

  async cancel() {
    await this.cancelButton.click();
    await expect(this.root).toBeHidden();
  }
}

export { TIMING_OPTIONS };
