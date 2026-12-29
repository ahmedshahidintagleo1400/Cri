import { expect, Locator, Page } from '@playwright/test';
import { exactText } from '../utils/helpers';

/**
 * Devices > Edit Settings dialog (CL-8138). Verified in QE on 2026-12-16.
 * Hours of Operation is a Kendo ComboBox: hidden input#HoursOfOperationTypeClusterId holds the id,
 * the visible combobox (accessible name "Hours of Operation") holds the type name.
 * The Add Device dialog has a second, hidden copy, so everything is scoped to the visible window.
 */
export class EditDeviceDialog {
  readonly root: Locator;
  readonly hoo: Locator;

  constructor(private readonly page: Page) {
    this.root = page
      .locator('.k-window:visible')
      .filter({ has: page.locator('input#HoursOfOperationTypeClusterId') });
    this.hoo = this.root.getByRole('combobox', { name: 'Hours of Operation' });
  }

  async waitOpen() {
    await expect(this.root).toBeVisible();
    await expect(this.hoo).toBeVisible();
  }

  /** Type name currently shown ("" when no type is assigned). */
  async hooValue(): Promise<string> {
    return (await this.hoo.inputValue()).trim();
  }

  private options() {
    return this.page.locator('li[role="option"]:visible');
  }

  /** Opens the list with the arrow button and returns the option texts. Leaves it open. */
  async hooOptions(): Promise<string[]> {
    await this.root.locator('span.k-combobox').filter({ has: this.hoo }).locator('.k-select').click();
    await expect(this.options().first()).toBeVisible();
    return (await this.options().allInnerTexts()).map((t) => t.trim());
  }

  /** Pass "" to clear the assignment. */
  async selectHoo(name: string) {
    if (name === '') {
      await this.hoo.fill('');
      await this.hoo.press('Tab');
    } else {
      await this.hooOptions();
      await this.options().filter({ hasText: exactText(name) }).click();
    }
    await expect(this.hoo).toHaveValue(name);
  }

  async update() {
    await this.root.getByRole('button', { name: /Update/ }).click();
    await expect(this.root).toBeHidden();
  }

  async cancel() {
    await this.root.getByRole('button', { name: /Cancel/ }).click();
    await expect(this.root).toBeHidden();
  }
}
