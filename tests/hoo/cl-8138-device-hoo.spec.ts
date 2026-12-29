import { test, expect } from '../../fixtures/hoo.fixture';
import { env, uniqueName } from '../../config/test-data';
import { CustomersPage } from '../../pages/CustomersPage';
import { DevicesPage } from '../../pages/DevicesPage';
import { evidence } from '../../utils/helpers';

const ID = 'CL-8138';

/** Creates a QA type on the customer (enabled or not) and registers it for cleanup. */
async function createType(customers: CustomersPage, created: string[], tag: string, enabled: boolean) {
  const name = uniqueName(tag);
  await customers.goto();
  const m = await customers.openHoo(env.customer);
  const row = await m.addRow(name);
  if (enabled) await m.setEnabled(row, true);
  created.push(name);
  await m.save();
  return name;
}

/** Sets the device's HOO back to its original value. */
async function restoreDevice(devices: DevicesPage, original: string) {
  const dialog = await devices.openEdit(env.device);
  if ((await dialog.hooValue()) !== original) {
    await dialog.selectHoo(original);
    await dialog.update();
  } else {
    await dialog.cancel();
  }
}

test.describe(`${ID} Device Hours of Operation (read-only)`, () => {
  test('D00 moon icon tooltip matches CL-8141 (known defect: shows "Outside hours of operation")', async ({ devicesPage }) => {
    await devicesPage.open(env.device);
    const moon = devicesPage.moonIcon(env.device);
    test.skip((await moon.count()) === 0, 'Device is inside its hours right now; no moon to check');
    await expect(moon).toHaveAttribute('title', 'Device is outside configured Hours of Operation.');
  });

  test('D01 Edit Device shows the Hours of Operation dropdown', async ({ devicesPage, page }, info) => {
    const dialog = await devicesPage.openEdit(env.device);
    await expect(dialog.hoo).toBeVisible();
    info.annotations.push({ type: 'current HOO', description: await dialog.hooValue() });
    await evidence(info, `${ID}_D01_edit-device-hoo`, page);
    await dialog.cancel();
  });

  test('D02 dropdown lists only the enabled types', async ({ customersPage, devicesPage, page }, info) => {
    const enabled = await customersPage.enabledTypes(env.customer);
    const dialog = await devicesPage.openEdit(env.device);
    const options = (await dialog.hooOptions()).filter((o) => o !== '');
    await evidence(info, `${ID}_D02_options`, page);
    await page.keyboard.press('Escape');
    await dialog.cancel();
    expect([...options].sort()).toEqual([...enabled].sort());
  });
});

test.describe(`${ID} Device Hours of Operation (saves data)`, () => {
  test.skip(!env.allowWrite, 'Set HOO_ALLOW_WRITE=1 to run tests that save data in QE');
  test.describe.configure({ mode: 'serial' });

  test('D05 assign, persist, change and clear the device HOO', async ({ customersPage, devicesPage, createdTypes, page }, info) => {
    const first = await createType(customersPage, createdTypes, 'DEV1', true);
    const second = await createType(customersPage, createdTypes, 'DEV2', true);
    let dialog = await devicesPage.openEdit(env.device);
    const original = await dialog.hooValue();
    await dialog.cancel();
    try {
      for (const value of [first, second, '']) {
        dialog = await devicesPage.openEdit(env.device);
        await dialog.selectHoo(value);
        await dialog.update();
        dialog = await devicesPage.openEdit(env.device);
        await expect(dialog.hoo).toHaveValue(value);
        await evidence(info, `${ID}_D05_saved_${value || 'blank'}`, page);
        await dialog.cancel();
      }
    } finally {
      await restoreDevice(devicesPage, original);
    }
  });

  test('D06 assigned type cannot be disabled or deleted', async ({ customersPage, devicesPage, createdTypes, page }, info) => {
    const name = await createType(customersPage, createdTypes, 'INUSE', true);
    let dialog = await devicesPage.openEdit(env.device);
    const original = await dialog.hooValue();
    await dialog.selectHoo(name);
    await dialog.update();
    try {
      await customersPage.goto();
      let m = await customersPage.openHoo(env.customer);
      let row = await m.rowByName(name);
      await m.toggleEnabled(row);
      await expect(m.enabledBox(row)).toBeChecked(); // refuses to untick
      await expect(m.rowMessages(row)).toHaveText(`In use and cannot be disabled. Assigned devices: ${env.device}`);
      await evidence(info, `${ID}_D06_disable-warning`, page);
      await m.cancel(); // nothing saved

      await customersPage.goto();
      m = await customersPage.openHoo(env.customer);
      row = await m.rowByName(name);
      await m.trashButton(row).click();
      await expect(m.rowMessages(row)).toHaveText(
        `"${name}" is in use and cannot be deleted. Assigned devices: ${env.device}`,
      );
      await evidence(info, `${ID}_D06_delete-warning`, page);
      await m.cancel(); // nothing saved
    } finally {
      await restoreDevice(devicesPage, original); // unassign first so cleanup can delete the type
    }
  });

  test('D07 disabled type is not offered on the device', async ({ customersPage, devicesPage, createdTypes, page }) => {
    const name = await createType(customersPage, createdTypes, 'DISABLED', false);
    const dialog = await devicesPage.openEdit(env.device);
    const options = await dialog.hooOptions();
    await page.keyboard.press('Escape');
    await dialog.cancel();
    expect(options).not.toContain(name);
  });
});
