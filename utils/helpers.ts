import { Locator, Page, TestInfo } from '@playwright/test';

export const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
export const exactText = (s: string) => new RegExp(`^\\s*${escapeRegExp(s)}\\s*$`);

/** Saves screenshots/<name>.png and attaches it to the HTML report. Name it CL-xxxx_TC-yy_step. */
export async function evidence(testInfo: TestInfo, name: string, target: Page | Locator) {
  const path = `screenshots/${name}.png`;
  const body = await target.screenshot({ path });
  await testInfo.attach(name, { body, contentType: 'image/png' });
  return body;
}

/** True when an "rgb(r, g, b)" colour is clearly red/pink rather than grey or black. */
export function isRed(rgb: string) {
  const m = rgb.match(/\d+/g);
  if (!m) return false;
  const [r, g, b] = m.map(Number);
  return r > 150 && r - g > 80 && r - b > 30;
}
