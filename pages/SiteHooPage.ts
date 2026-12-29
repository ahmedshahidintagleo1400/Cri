import { expect, Locator, Page } from '@playwright/test';
import { exactText } from '../utils/helpers';

export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
export type Day = (typeof DAYS)[number];

/** Sites > Hours of Operation ("Manage Hours of Operation", /HoursOfOperation, CL-8201). Verified 2026-12-16. */
export class SiteHooPage {
  constructor(private readonly page: Page) {}

  async goto() {
    await this.page.goto('/HoursOfOperation');
    await expect(this.page.getByRole('heading', { name: 'Manage Hours of Operation' })).toBeVisible();
  }

  siteRow(site: string) {
    return this.page.locator('tr').filter({ has: this.page.getByRole('gridcell', { name: site, exact: true }) });
  }

  /** Expands the site and returns its detail panel. */
  async openSite(site: string): Promise<Locator> {
    const row = this.siteRow(site);
    await expect(row).toBeVisible();
    await row.locator('td.k-hierarchy-cell').click();
    const detail = row.locator('xpath=following-sibling::tr[1]');
    await expect(detail.locator('[id^="siteHooDays-"] tbody tr')).toHaveCount(7);
    return detail;
  }

  typeDropdown(detail: Locator) {
    return detail.getByRole('listbox').first();
  }

  async selectType(detail: Locator, type: string) {
    await this.typeDropdown(detail).click();
    await this.page.locator('[role="option"]:visible').filter({ hasText: exactText(type) }).click();
    await expect(this.typeDropdown(detail)).toContainText(type);
  }

  followDefault(detail: Locator) {
    return detail.getByRole('checkbox', { name: 'Follow Default Screen On/Off Timing' });
  }

  dayRow(detail: Locator, day: Day) {
    return detail.locator('[id^="siteHooDays-"] tbody tr').nth(DAYS.indexOf(day));
  }

  openBox(detail: Locator, day: Day) {
    return this.dayRow(detail, day).locator('input.site-hoo-open-checkbox');
  }

  async setOpen(detail: Locator, day: Day, open: boolean) {
    const box = this.openBox(detail, day);
    if ((await box.isChecked()) !== open) await box.click();
    await expect(box).toBeChecked({ checked: open });
  }

  /** Time cells use in-cell Kendo TimePickers (format "hh:mm tt", 15-minute steps). */
  async setTimes(detail: Locator, day: Day, open: string, close: string) {
    const row = this.dayRow(detail, day);
    await row.locator('td').nth(1).click();
    await this.page.locator('input#OpenTime').fill(open);
    await row.locator('td').nth(2).click();
    await this.page.locator('input#CloseTime').fill(close);
    await row.locator('td').nth(0).click(); // commit the edit
    await expect(row.locator('td').nth(1)).toHaveText(open);
    await expect(row.locator('td').nth(2)).toHaveText(close);
  }

  async readDay(detail: Locator, day: Day) {
    const row = this.dayRow(detail, day);
    return {
      open: (await row.locator('td').nth(1).innerText()).trim(),
      close: (await row.locator('td').nth(2).innerText()).trim(),
      isOpen: await this.openBox(detail, day).isChecked(),
    };
  }

  async save(detail: Locator) {
    await detail.getByRole('button', { name: 'Save Changes' }).click();
    await expect(this.page.getByText('Hours of Operation saved successfully.')).toBeVisible();
  }

  missingTimesError() {
    return this.page.getByText('Please enter valid opening and closing times for days marked as Open.');
  }
}
