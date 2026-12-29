import { expect, Locator, Page } from '@playwright/test';
import { EditDeviceDialog } from './EditDeviceDialog';

/** Devices page: filter, details, Edit Settings, Preview current schedule. Verified in QE 2026-12-16. */
export class DevicesPage {
  constructor(private readonly page: Page) {}

  private async waitForGrid() {
    await expect(this.page.getByText('Loading...').first()).toBeHidden();
  }

  async goto() {
    await this.page.goto('/Devices');
    await this.waitForGrid();
  }

  row(device: string) {
    return this.page
      .getByRole('row')
      .filter({ has: this.page.getByRole('gridcell', { name: device, exact: true }) });
  }

  async filterByName(device: string) {
    await this.page
      .getByRole('columnheader', { name: 'Column Settings Device Name' })
      .getByLabel('Column Settings')
      .click();
    await this.page.getByRole('menuitem', { name: /Filter/ }).click();
    await this.page.getByRole('textbox', { name: 'Value', exact: true }).fill(device);
    await this.page.getByRole('button', { name: 'Filter', exact: true }).click();
    await this.waitForGrid();
    await expect(this.row(device)).toBeVisible();
  }

  /** CL-8141 moon icon: <img src="Content/img/moon-icon.png" title="Outside hours of operation">. */
  moonIcon(device: string) {
    return this.row(device).locator('img[src*="moon-icon"]');
  }

  private detailRow() {
    return this.page.locator('tr.k-detail-row:visible');
  }

  async expand(device: string) {
    if (!(await this.detailRow().getByText('Edit Settings').isVisible())) {
      await this.row(device).locator('td.k-hierarchy-cell').click();
    }
    await expect(this.detailRow().getByText('Edit Settings')).toBeVisible();
  }

  async open(device: string) {
    await this.goto();
    await this.filterByName(device);
  }

  async openEdit(device: string): Promise<EditDeviceDialog> {
    await this.open(device);
    await this.expand(device);
    await this.detailRow().getByText('Edit Settings').click();
    const dialog = new EditDeviceDialog(this.page);
    await dialog.waitOpen();
    return dialog;
  }

  /**
   * "Preview current schedule" opens a new tab (/Demos/PreviewCurrentSchedule).
   * Returns that tab and the screen area (iframe#iframe-screen1) to measure.
   */
  async openPreview(device: string): Promise<{ page: Page; screen: Locator }> {
    await this.open(device);
    await this.expand(device);
    const [preview] = await Promise.all([
      this.page.context().waitForEvent('page'),
      this.detailRow().getByText('Preview current schedule').click(),
    ]);
    await preview.waitForLoadState('load');
    await expect(preview).toHaveURL(/PreviewCurrentSchedule/);
    const screen = preview.locator('iframe#iframe-screen1');
    await expect(screen).toBeVisible();
    return { page: preview, screen };
  }
}
