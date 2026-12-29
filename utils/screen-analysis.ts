import { BrowserContext } from '@playwright/test';

export interface ScreenStats {
  /** Share of pixels darker than the threshold (0..1). */
  darkRatio: number;
  /** Average luminance (0..255). */
  meanLuma: number;
}

export type ScreenState = 'black' | 'content' | 'unclear';

const DARK_LUMA = 24;
const BLACK_MIN_RATIO = 0.98; // at least 98% dark pixels = black screen
const CONTENT_MAX_RATIO = 0.9; // at most 90% dark pixels = content is showing

/**
 * Measures how dark a PNG screenshot is. Decoding happens in a scratch about:blank tab,
 * so no image library is needed and the app page is not touched.
 */
export async function measureDarkness(context: BrowserContext, png: Buffer): Promise<ScreenStats> {
  const scratch = await context.newPage();
  try {
    return await scratch.evaluate(
      async ({ b64, darkLuma }) => {
        const img = new Image();
        img.src = `data:image/png;base64,${b64}`;
        await img.decode();
        const canvas = document.createElement('canvas');
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let dark = 0;
        let sum = 0;
        const pixels = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          const luma = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
          sum += luma;
          if (luma < darkLuma) dark++;
        }
        return { darkRatio: dark / pixels, meanLuma: sum / pixels };
      },
      { b64: png.toString('base64'), darkLuma: DARK_LUMA },
    );
  } finally {
    await scratch.close();
  }
}

export function classify(stats: ScreenStats): ScreenState {
  if (stats.darkRatio >= BLACK_MIN_RATIO) return 'black';
  if (stats.darkRatio <= CONTENT_MAX_RATIO) return 'content';
  return 'unclear';
}
