// One grid unit in em of Sora Bold; the H's cap top is y 5.3 and its baseline y 29.
export const LOGO_UNIT_EM = 0.03092;

export const LOGO_MARK_VIEWBOX = { minX: 7.5, minY: 4, width: 21.57, height: 33 } as const;

export const LOGO_MARK_PATHS = {
  stem: 'M8 5.3 H13.2 V29 H8 Z',
  arch: { d: 'M10.6 24 a7.685 7.685 0 0 1 15.37 0 V29', strokeWidth: 5.2 },
  post: 'M23.37 5.3 H28.57 V18.89 A11.485 11.485 0 0 0 23.37 13.7 Z',
  door: 'M14.4 29 V24 A3.885 3.885 0 0 1 22.17 24 V29 Z',
} as const;

// Traced from @expo-google-fonts/sora 700Bold/Sora_700Bold.ttf, glyphs i r z with kerning and overlaps removed, placed after the H's 0.8 em.
export const LOGO_LETTERS = {
  iStem:
    'M34.42 29 L34.42 11.28 L39.6 11.28 L39.6 29 Z M32.06 15.09 L32.06 11.28 L39.6 11.28 L39.6 15.09 Z',
  iDot: 'M36.43 9.53 C35.46 9.53 34.74 9.28 34.28 8.77 C33.81 8.26 33.58 7.62 33.58 6.85 C33.58 6.05 33.81 5.4 34.28 4.89 C34.74 4.38 35.46 4.13 36.43 4.13 C37.4 4.13 38.12 4.38 38.58 4.89 C39.04 5.4 39.27 6.05 39.27 6.85 C39.27 7.62 39.04 8.26 38.58 8.77 C38.12 9.28 37.4 9.53 36.43 9.53 Z',
  r: 'M44.38 29 L44.38 11.28 L48.49 11.28 L48.49 17.13 C48.69 15.46 49.19 14.11 50 13.09 C51.06 11.73 52.61 11.05 54.64 11.05 L55.32 11.05 L55.32 15.51 L54.02 15.51 C52.6 15.51 51.5 15.9 50.72 16.66 C49.95 17.43 49.56 18.53 49.56 19.98 L49.56 29 Z',
  z: 'M56.84 29 L56.84 25.38 L64.94 15.67 L64.6 15.25 L56.87 15.25 L56.87 11.28 L70.81 11.28 L70.81 14.9 L62.69 24.62 L63.01 25.02 L71.07 25.02 L71.07 29 Z',
} as const;

export const LOGO_FULL_VIEWBOX = { minX: 7.5, minY: 2.83, width: 64.07, height: 27.47 } as const;

export interface LogoViewBox {
  minX: number;
  minY: number;
  width: number;
  height: number;
}

export function toViewBox(box: LogoViewBox): string {
  return `${box.minX} ${box.minY} ${box.width} ${box.height}`;
}

export function resolveLogoFullBox(emSize: number): { width: number; height: number } {
  return {
    width: LOGO_FULL_VIEWBOX.width * LOGO_UNIT_EM * emSize,
    height: LOGO_FULL_VIEWBOX.height * LOGO_UNIT_EM * emSize,
  };
}

export function resolveLogoMarkWidth(height: number): number {
  return (height * LOGO_MARK_VIEWBOX.width) / LOGO_MARK_VIEWBOX.height;
}
