import { test, expect } from '../../fixtures/hoo.fixture';
import { DEFAULT_TIMING, env, TIMING_OPTIONS, uniqueName } from '../../config/test-data';
import { evidence, isRed } from '../../utils/helpers';

const ID = 'CL-8136';

test.describe(`${ID} Customer Hours of Operation (read-only)`, () => {
  test.beforeEach(async ({ customersPage }) => {
    await customersPage.goto();
  });

  test('C01 HOO column and button are shown for the customer', async ({ customersPage, page }, info) => {
    await expect(customersPage.hooButtons().first()).toBeVisible();
    await expect(customersPage.row(env.customer).getByRole('button', { name: 'Hours of Operation' })).toBeVisible();
    await evidence(info, `${ID}_C01_hoo-column`, page);
  });

  test('C02 button opens the modal with Add, Save and Cancel', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    await expect(m.addButton).toBeVisible();
    await expect(m.saveButton).toBeVisible();
    await expect(m.cancelButton).toBeVisible();
    await evidence(info, `${ID}_C02_modal`, page);
    await m.cancel();
  });

  test('C03 expanding a type shows both timing settings', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const detail = await m.expand(m.rows.first());
    expect(TIMING_OPTIONS).toContain(await m.readTiming(detail, 'on'));
    expect(TIMING_OPTIONS).toContain(await m.readTiming(detail, 'off'));
    await evidence(info, `${ID}_C03_expanded`, page);
    await m.cancel();
  });

  test('C04 new type defaults: Enabled unchecked, both timings 30 minutes', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const row = await m.addRow(uniqueName('DEFAULTS'));
    await expect(m.enabledBox(row)).not.toBeChecked();
    const detail = await m.expand(row);
    expect(await m.readTiming(detail, 'on')).toBe(DEFAULT_TIMING);
    expect(await m.readTiming(detail, 'off')).toBe(DEFAULT_TIMING);
    await evidence(info, `${ID}_C04_defaults`, page);
    await m.cancel();
  });

  test('C05 timing options are 0 min to 3 h in 30-minute steps', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const detail = await m.expand(m.rows.first());
    expect(await m.timingOptions(detail, 'on')).toEqual([...TIMING_OPTIONS]);
    expect(await m.timingOptions(detail, 'off')).toEqual([...TIMING_OPTIONS]);
    await evidence(info, `${ID}_C05_options`, page);
    await m.cancel();
  });

  test('C06 blank name shows "Name is required" and disables Save', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const row = await m.addRow();
    await expect(row.getByText('Name is required')).toBeVisible();
    await expect(m.saveButton).toBeDisabled();
    await evidence(info, `${ID}_C06_blank-name`, page);
    await m.cancel();
  });

  test('C07 duplicate name is flagged on both rows and disables Save', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const existing = (await m.names()).find((n) => n.trim() !== '');
    test.skip(!existing, 'Customer has no HOO types to duplicate');
    await m.addRow(existing!);
    await expect(m.root.getByText('Name must be unique')).toHaveCount(2);
    await expect(m.saveButton).toBeDisabled();
    await evidence(info, `${ID}_C07_duplicate`, page);
    await m.cancel();
  });

  test('C08 name is limited to 100 characters', async ({ customersPage }) => {
    const m = await customersPage.openHoo(env.customer);
    const row = await m.addRow('x'.repeat(101));
    await expect(m.nameInput(row)).toHaveAttribute('maxlength', '100');
    expect((await m.nameInput(row).inputValue()).length).toBe(100);
    await m.cancel();
  });

  test('C09 names are unique ignoring case, and spaces-only is blank', async ({ customersPage }) => {
    const m = await customersPage.openHoo(env.customer);
    const existing = (await m.names()).find((n) => /[a-z]/i.test(n));
    test.skip(!existing, 'Customer has no HOO types');
    const row = await m.addRow(existing!.toUpperCase() === existing ? existing!.toLowerCase() : existing!.toUpperCase());
    await expect(m.rowMessages(row)).toHaveText('Name must be unique');
    await m.nameInput(row).fill('     ');
    await m.nameInput(row).press('Tab');
    await expect(m.rowMessages(row)).toHaveText('Name is required');
    await expect(m.saveButton).toBeDisabled();
    await m.cancel();
  });

  test('C10 CURDD-sourced types are read-only', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const locked = m.root.locator('input.hoo-name:disabled');
    test.skip((await locked.count()) === 0, 'No CURDD-sourced types for this customer');
    await expect(m.root.getByTitle(/comes from the CURDD API and can't be edited/).first()).toBeVisible();
    await evidence(info, `${ID}_C10_curdd-readonly`, page);
    await m.cancel();
  });

  test('C11 Cancel discards unsaved changes', async ({ customersPage }) => {
    let m = await customersPage.openHoo(env.customer);
    const before = await m.names();
    await m.addRow(uniqueName('CANCEL'));
    await m.cancel();
    m = await customersPage.openHoo(env.customer);
    expect(await m.names()).toEqual(before);
    await m.cancel();
  });

  test('C19 trash icons are red', async ({ customersPage, page }, info) => {
    const m = await customersPage.openHoo(env.customer);
    const color = await m.trashColor(m.rows.first());
    expect(isRed(color), `trash icon colour was ${color}`).toBe(true);
    await evidence(info, `${ID}_C19_trash-red`, page);
    await m.cancel();
  });
});

test.describe(`${ID} Customer Hours of Operation (saves data)`, () => {
  test.skip(!env.allowWrite, 'Set HOO_ALLOW_WRITE=1 to run tests that save data in QE');
  test.describe.configure({ mode: 'serial' });

  test('C12 created type is saved and shown on reopen', async ({ customersPage, createdTypes, page }, info) => {
    const name = uniqueName('CREATE');
    await customersPage.goto();
    let m = await customersPage.openHoo(env.customer);
    await m.addRow(name);
    createdTypes.push(name);
    await m.save();

    await customersPage.goto();
    m = await customersPage.openHoo(env.customer);
    const row = await m.rowByName(name);
    await expect(m.enabledBox(row)).not.toBeChecked();
    const detail = await m.expand(row);
    expect(await m.readTiming(detail, 'on')).toBe(DEFAULT_TIMING);
    expect(await m.readTiming(detail, 'off')).toBe(DEFAULT_TIMING);
    await evidence(info, `${ID}_C12_persisted`, page);
    await m.cancel();
  });

  test('C13 each type keeps its own enabled state and timings', async ({ customersPage, createdTypes }) => {
    const a = uniqueName('A');
    const b = uniqueName('B');
    await customersPage.goto();
    let m = await customersPage.openHoo(env.customer);
    const rowA = await m.addRow(a);
    await m.setTiming(await m.expand(rowA), 'on', '1 hour');
    await m.setTiming(await m.expand(rowA), 'off', '0 minutes');
    const rowB = await m.addRow(b);
    await m.setEnabled(rowB, true);
    await m.setTiming(await m.expand(rowB), 'on', '3 hours');
    await m.setTiming(await m.expand(rowB), 'off', '2 hours 30 minutes');
    createdTypes.push(a, b);
    await m.save();

    await customersPage.goto();
    m = await customersPage.openHoo(env.customer);
    const savedA = await m.rowByName(a);
    const savedB = await m.rowByName(b);
    await expect(m.enabledBox(savedA)).not.toBeChecked();
    await expect(m.enabledBox(savedB)).toBeChecked();
    const detailA = await m.expand(savedA);
    expect(await m.readTiming(detailA, 'on')).toBe('1 hour');
    expect(await m.readTiming(detailA, 'off')).toBe('0 minutes');
    const detailB = await m.expand(await m.rowByName(b));
    expect(await m.readTiming(detailB, 'on')).toBe('3 hours');
    expect(await m.readTiming(detailB, 'off')).toBe('2 hours 30 minutes');
    await m.cancel();
  });

  test('C15 unassigned type can be disabled and then deleted', async ({ customersPage, createdTypes }) => {
    const name = uniqueName('DELETE');
    await customersPage.goto();
    let m = await customersPage.openHoo(env.customer);
    await m.setEnabled(await m.addRow(name), true);
    createdTypes.push(name);
    await m.save();

    await customersPage.goto();
    m = await customersPage.openHoo(env.customer);
    await m.setEnabled(await m.rowByName(name), false);
    await m.save();

    await customersPage.goto();
    m = await customersPage.openHoo(env.customer);
    await expect(m.enabledBox(await m.rowByName(name))).not.toBeChecked();
    await m.trashButton(await m.rowByName(name)).click();
    await m.save();

    await customersPage.goto();
    m = await customersPage.openHoo(env.customer);
    expect(await m.findRow(name)).toBeNull();
    await m.cancel();
  });
});
