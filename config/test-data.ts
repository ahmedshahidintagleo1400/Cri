export const AUTH_FILE = 'auth/qe.json';

export const env = {
  customer: process.env.HOO_CUSTOMER ?? "Culver's",
  site: process.env.HOO_SITE ?? 'Adrian MI - S Main St - 0321',
  /** Site timezone from Edit Site (US/Eastern). */
  siteTimeZone: process.env.HOO_SITE_TZ ?? 'America/New_York',
  device: process.env.HOO_DEVICE ?? 'SN_MHK_urldevice',
  /** Tests that save data in QE only run when HOO_ALLOW_WRITE=1. */
  allowWrite: process.env.HOO_ALLOW_WRITE === '1',
  /** Time to let media render in the preview before measuring it. */
  previewSettleMs: Number(process.env.HOO_PREVIEW_SETTLE_MS ?? 8000),
};

export const TIMING_OPTIONS = [
  '0 minutes',
  '30 minutes',
  '1 hour',
  '1 hour 30 minutes',
  '2 hours',
  '2 hours 30 minutes',
  '3 hours',
] as const;

export type Timing = (typeof TIMING_OPTIONS)[number];

export const DEFAULT_TIMING: Timing = '30 minutes';

/** Every record a test creates starts with this prefix, so cleanup never touches real data. */
export const QA_PREFIX = '_QA_AUTO_';
export const uniqueName = (tag: string) => `${QA_PREFIX}${tag}_${Date.now()}`;
