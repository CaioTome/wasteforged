import { Dark, setCssVar } from 'quasar';
import { IThemeConfig } from 'src/components/models';

export const THEME_PRESETS: Record<string, Omit<IThemeConfig, 'preset'>> = {
  pipBoyGreen: {
    primary: '#18ff62',
    secondary: '#0c2e16',
    dark: '#040c06',
    card: '#09170c',
    text: '#c8ffd8',
    hazard: '#b8ff29',
  },
  mojaveAmber: {
    primary: '#ffb642',
    secondary: '#33220a',
    dark: '#0d0904',
    card: '#1a1207',
    text: '#ffeacc',
    hazard: '#ff6f3c',
  },
  vaultTecBlue: {
    primary: '#4dc3ff',
    secondary: '#123c73',
    dark: '#051329',
    card: '#0a1f42',
    text: '#e6f4ff',
    hazard: '#ffd52e',
  },
  instituteWhite: {
    primary: '#c62828',
    secondary: '#e2e8f0',
    dark: '#f5f7fa',
    card: '#ffffff',
    text: '#111827',
    hazard: '#ea580c',
  },
  brotherhoodSteel: {
    primary: '#ff8f33',
    secondary: '#2b303a',
    dark: '#0e1116',
    card: '#171c24',
    text: '#e5e9f0',
    hazard: '#ef4444',
  },
  railroad: {
    primary: '#e05a47',
    secondary: '#2d2320',
    dark: '#100c0b',
    card: '#1b1513',
    text: '#f5e6d3',
    hazard: '#f59e0b',
  },
  minutemen: {
    primary: '#60a5fa',
    secondary: '#1e3a5f',
    dark: '#07111f',
    card: '#0e1e36',
    text: '#f3ead8',
    hazard: '#eab308',
  },
};

function parseHexRgb(hex: string): [number, number, number] {
  const clean = (hex || '#18ff62').trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{6}$/.test(clean)) {
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    return [
      parseInt(clean[0] + clean[0], 16),
      parseInt(clean[1] + clean[1], 16),
      parseInt(clean[2] + clean[2], 16),
    ];
  }
  return [24, 255, 98];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * Computes the Scaleform multiplicative luminance matrix for <feColorMatrix type="matrix">
 * so grayscale/white FO4Icons SVGs map white -> exact phosphor hex, gray -> tinted shade,
 * and black -> #000000 (preserving internal outlines and details).
 */
export function computePhosphorMatrix(hexColor: string): string {
  const [r, g, b] = parseHexRgb(hexColor);
  const rp = r / 255;
  const gp = g / 255;
  const bp = b / 255;

  const fmt = (n: number) => n.toFixed(4);
  const lr = 0.2126;
  const lg = 0.7152;
  const lb = 0.0722;

  return [
    fmt(lr * rp), fmt(lg * rp), fmt(lb * rp), '0', '0',
    fmt(lr * gp), fmt(lg * gp), fmt(lb * gp), '0', '0',
    fmt(lr * bp), fmt(lg * bp), fmt(lb * bp), '0', '0',
    '0', '0', '0', '1', '0',
  ].join(' ');
}

export function defaultTheme(): IThemeConfig {
  return {
    preset: 'pipBoyGreen',
    ...THEME_PRESETS.pipBoyGreen,
  };
}

export function applyTheme(theme?: IThemeConfig): void {
  const t = { ...defaultTheme(), ...(theme || {}) };
  setCssVar('primary', t.primary);
  setCssVar('secondary', t.secondary);
  setCssVar('positive', t.primary);
  setCssVar('dark', t.dark);
  setCssVar('dark-page', t.dark);

  const [dr, dg, db] = parseHexRgb(t.dark);
  const darkLuminance = (0.2126 * dr + 0.7152 * dg + 0.0722 * db) / 255;
  Dark.set(darkLuminance < 0.5);

  if (typeof document !== 'undefined') {
    const [r, g, b] = parseHexRgb(t.primary);
    const [sr, sg, sb] = parseHexRgb(t.secondary);
    const mid = rgbToHex(r * 0.72, g * 0.72, b * 0.72);
    const dim = rgbToHex(r * 0.32, g * 0.32, b * 0.32);
    const root = document.documentElement.style;

    root.setProperty('--sf-card-bg', t.card);
    root.setProperty('--sf-text-color', t.text);
    root.setProperty('--sf-dark-bg', t.dark);
    root.setProperty('--wf-primary-color', t.primary);
    root.setProperty('--wf-hazard-color', t.hazard || '#b8ff29');

    root.setProperty('--pip-bg-deep', t.dark);
    root.setProperty('--pip-bg-surface', t.card);
    root.setProperty('--pip-phosphor', t.primary);
    root.setProperty('--pip-phosphor-mid', mid);
    root.setProperty('--pip-phosphor-dim', dim);
    root.setProperty('--pip-secondary-tint', `rgba(${sr}, ${sg}, ${sb}, 0.35)`);
    root.setProperty('--pip-cell-location', `rgba(${r}, ${g}, ${b}, 0.16)`);
    root.setProperty('--pip-cell-rumor', `rgba(${r}, ${g}, ${b}, 0.06)`);
    root.setProperty('--pip-cell-passage', `rgba(${r}, ${g}, ${b}, 0.08)`);
    root.setProperty('--pip-glow', `rgba(${r}, ${g}, ${b}, 0.34)`);
    root.setProperty('--pip-glow-soft', `rgba(${r}, ${g}, ${b}, 0.14)`);
    root.setProperty('--pip-border', `rgba(${r}, ${g}, ${b}, 0.42)`);
    root.setProperty('--pip-border-strong', `rgba(${r}, ${g}, ${b}, 0.85)`);
    root.setProperty('--pip-rad', '#ff4d36');
  }
}
