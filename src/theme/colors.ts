/**
 * Color tokens from the Figma file ("Telas do MVP", dark mode).
 * Names mirror the Figma variables (bg/app → bg.app). The light mode lands later.
 */
export const colors = {
  bg: {
    app: '#0E0E10',
    surface: '#19191C',
    surface2: '#2A2A2E',
  },
  text: {
    primary: '#F2F1EE',
    secondary: '#9A978F',
    muted: '#5E5C57',
  },
  border: {
    default: '#242428',
  },
  accent: {
    default: '#FF6B3D',
    /** Content placed on top of the accent color. */
    on: '#0E0E10',
  },
  status: {
    success: '#3DAA70',
  },
} as const;

export type Colors = typeof colors;
