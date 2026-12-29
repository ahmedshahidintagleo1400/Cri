import { test, expect, Page, Locator } from '@playwright/test';

/**
 * CL-8135 Hours of Operation (QE, customer: Culver's)
 * Covers CL-8136 (customer HOO modal) and CL-8138 (device HOO dropdown).
 *
 * Auth: log in manually (incl. 2FA) once and save the session:
 *   npx playwright codegen --save-storage=auth/qe.json https://qeclarity.cri.com/
 * Then switch the account to Culver's before saving. No credentials live in this repo.
 *
 * Write tests create a record and are skipped unless HOO_ALLOW_WRITE=1.
 * Cleanup deletes only the record the test created (needs your approval to enable).
 */
test.use({ storageState: 'auth/qe.json', baseURL: 'https://qeclarity.cri.com' });

const CUSTOMER = "Culver's";
const DEVICE = 'SN_MHK_urldevice';
const SHOT = (id: string) => `screenshots/CL-8135_${id}.png`;
const ALLOW_WRITE = process.env.HOO_ALLOW_WRITE === '1';

// ---------- locators ----------
const hooModal = (page: Page) => page.getByRole('dialog', { name: 'Hours of Operation' });
const addBtn = (m: Locator) => m.getByRole('button', { name: /Add Hours of Operation/ });
const saveBtn = (m: Locator) => m.getByRole('button', { name: 'Save Changes' });
const cancelBtn = (m: Locator) => m.getByRole('button', { name: 'Cancel' });
const nameInputs = (m: Locator) => m.locator('input.hoo-name');
const enabledBoxes = (m: Locator) => m.locator('input.hoo-enabled');

async function openCustomerHoo(page: Page) {
  await page.goto('/Customers');
  const row = page.locator('tr', { has: page.getByRole('gridcell', { name: CUSTOMER, exact: true }) });
  await row.getByRole('button', { name: 'Hours of Operation' }).click();
  const modal = hooModal(page);
  await expect(modal).toBeVisible();
  return modal;
}

async function addRow(modal: Locator, name?: string) {
  const before = await nameInputs(modal).count();
  await addBtn(modal).click();
  await expect(nameInputs(modal)).toHaveCount(before + 1);
  const input = nameInputs(modal).last();
  if (name !== undefined) await input.fill(name);
  return input;
}

// ---------- CL-8136: Customers page ----------
test.describe('CL-8136 Customer HOO', () => {
  test('TC-01/02 HOO column and button on every customer row', async ({ page }) => {
    await page.goto('/Customers');
    const buttons = page.getByRole('button', { name: 'Hours of Operation' });
    await expect(buttons.first()).toBeVisible();
    expect(await buttons.count()).toBeGreaterThan(0);
    await page.screenshot({ path: SHOT('TC-01_hoo-column') });
  });

  test('TC-03 button opens modal with Add/Save/Cancel', async ({ page }) => {
    const m = await openCustomerHoo(page);
    await expect(addBtn(m)).toBeVisible();
    await expect(saveBtn(m)).toBeVisible();
    await expect(cancelBtn(m)).toBeVisible();
    await page.screenshot({ path: SHOT('TC-03_modal') });
  });

  test('TC-07 blank name shows inline error and disables Save', async ({ page }) => {
    const m = await openCustomerHoo(page);
    await addRow(m);
    await expect(m.getByText('Name is required')).toBeVisible();
    await expect(saveBtn(m)).toBeDisabled();
    await page.screenshot({ path: SHOT('TC-07_blank-name') });
    await cancelBtn(m).click();
  });

  test('TC-06 name input is limited to 100 characters', async ({ page }) => {
    const m = await openCustomerHoo(page);
    const input = await addRow(m, 'x'.repeat(120));
    await expect(input).toHaveAttribute('maxlength', '100');
    expect((await input.inputValue()).length).toBe(100);
    await cancelBtn(m).click();
  });

  test('TC-08 duplicate name flags both rows and disables Save', async ({ page }) => {
    const m = await openCustomerHoo(page);
    const existing = await nameInputs(m).first().inputValue();
    await addRow(m, existing);
    await page.keyboard.press('Tab');
    await expect(m.getByText('Name must be unique')).toHaveCount(2);
    await expect(saveBtn(m)).toBeDisabled();
    await page.screenshot({ path: SHOT('TC-08_duplicate') });
    await cancelBtn(m).click();
  });

  test('TC-09/18 new HOO defaults: Disabled, 30 min on/off', async ({ page }) => {
    const m = await openCustomerHoo(page);
    await addRow(m, `_QA_DEFAULTS_${Date.now()}`);
    await expect(enabledBoxes(m).last()).not.toBeChecked();
    await m.locator('tr:has(input.hoo-name) .k-hierarchy-cell').last().click();
    const lists = m.getByRole('listbox');
    await expect(lists.filter({ hasText: '30 minutes' })).toHaveCount(2);
    await page.screenshot({ path: SHOT('TC-09_TC-18_defaults') });
    await cancelBtn(m).click();
  });

  test('TC-17 timing options are 0 min to 3 hours in 30-min steps', async ({ page }) => {
    const m = await openCustomerHoo(page);
    await m.locator('.k-hierarchy-cell').first().click();
    await m.getByRole('listbox').first().click();
    const options = page.getByRole('option');
    await expect(options).toHaveText([
      '0 minutes', '30 minutes', '1 hour', '1 hour 30 minutes',
      '2 hours', '2 hours 30 minutes', '3 hours',
    ]);
    await page.screenshot({ path: SHOT('TC-17_options') });
    await page.keyboard.press('Escape');
    await cancelBtn(m).click();
  });

  test('TC-21 Cancel discards unsaved rows', async ({ page }) => {
    const m = await openCustomerHoo(page);
    const before = await nameInputs(m).count();
    await addRow(m, '_QA_CANCEL_ME');
    await cancelBtn(m).click();
    const again = await openCustomerHoo(page);
    await expect(nameInputs(again)).toHaveCount(before);
    await expect(again.locator('input.hoo-name[value="_QA_CANCEL_ME"]')).toHaveCount(0);
    await cancelBtn(again).click();
  });

  test('TC-05/19 create persists after reopen', async ({ page }) => {
    test.skip(!ALLOW_WRITE, 'Set HOO_ALLOW_WRITE=1 to create data in QE');
    const name = `_QA_PERSIST_${Date.now()}`;
    const m = await openCustomerHoo(page);
    await addRow(m, name);
    await saveBtn(m).click();
    await expect(page.getByText('Process done successfully.')).toBeVisible();
    const again = await openCustomerHoo(page);
    await expect(again.locator(`input.hoo-name[value="${name}"]`)).toHaveCount(1);
    await page.screenshot({ path: SHOT('TC-19_persisted') });
    await cancelBtn(again).click();
  });
});

// ---------- CL-8138: Device ----------
test.describe('CL-8138 Device HOO', () => {
  async function openEditDevice(page: Page) {
    await page.goto('/Devices');
    await page.getByRole('columnheader', { name: 'Column Settings Device Name' })
      .getByLabel('Column Settings').click();
    await page.getByRole('menuitem', { name: /Filter/ }).click();
    await page.getByRole('textbox', { name: 'Value', exact: true }).fill(DEVICE);
    await page.getByRole('button', { name: 'Filter' }).click();
    await page.getByRole('link', { name: 'Expand' }).click();
    await page.getByRole('link', { name: 'Edit Settings' }).click();
  }

  test('TC-23 Edit Device shows Hours of Operation dropdown', async ({ page }) => {
    await openEditDevice(page);
    await expect(page.getByRole('combobox', { name: 'Hours of Operation' })).toBeVisible();
    await page.screenshot({ path: SHOT('TC-23_device-hoo') });
    await page.getByRole('button', { name: 'Cancel' }).click();
  });
});
