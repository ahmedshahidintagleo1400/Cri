import { test as setup, expect } from '@playwright/test';
import { AUTH_FILE, env } from '../config/test-data';

/**
 * Manual login. Nothing is typed or stored by this script except the session cookies.
 * 1. Enter your email, password and 2FA code in the browser window.
 * 2. If the header doesn't show the test customer, use Change Account (you may log in again).
 * The script saves the session as soon as the dashboard shows the right customer.
 */
setup('manual QE login with 2FA', async ({ page }) => {
  setup.setTimeout(10 * 60_000);
  await page.goto('/');
  console.log(`Log in and complete 2FA in the browser. Then switch the account to "${env.customer}".`);
  await page.waitForURL(/\/Dashboard\/Index/, { timeout: 5 * 60_000 });
  await expect(page.getByRole('navigation').getByText(env.customer, { exact: true })).toBeVisible({
    timeout: 5 * 60_000,
  });
  await page.context().storageState({ path: AUTH_FILE });
  console.log(`Session saved to ${AUTH_FILE}`);
});
