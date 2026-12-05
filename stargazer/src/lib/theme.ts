import { setCssVar } from 'quasar';
import { IThemeConfig } from 'src/components/models';

export const THEME_PRESETS: Record<string, Omit<IThemeConfig, 'preset'>> = {
  rustAmber: {
    primary: '#e69f38',
    secondary: '#4a3325',
    dark: '#181411',
    card: '#241e19',
    text: '#f2eadf',
    hazard: '#8bc34a',
  },
  pipPhosphor: {
    primary: '#3ddc84',
    secondary: '#1e3a26',
    dark: '#0c140e',
    card: '#132217',
    text: '#d7f9df',
    hazard: '#c6ff00',
  },
  uvQuarantine: {
    primary: '#ff7043',
    secondary: '#39325a',
    dark: '#12131a',
    card: '#1c1f2b',
    text: '#eceff4',
    hazard: '#b388ff',
  },
  chippedEarth: {
    primary: '#26c6da',
    secondary: '#6d4230',
    dark: '#121c19',
    card: '#1d2b27',
    text: '#e8f3ee',
    hazard: '#ff5252',
  },
  ashContrast: {
    primary: '#ffd54f',
    secondary: '#33383e',
    dark: '#0f0f0f',
    card: '#1b1b1b',
    text: '#ffffff',
    hazard: '#76ff03',
  },
};

export function defaultTheme(): IThemeConfig {
  return {
    preset: 'rustAmber',
    ...THEME_PRESETS.rustAmber,
  };
}

export function applyTheme(theme?: IThemeConfig): void {
  const t = { ...defaultTheme(), ...(theme || {}) };
  setCssVar('primary', t.primary);
  setCssVar('secondary', t.secondary);
  setCssVar('dark', t.dark);
  setCssVar('dark-page', t.dark);

  if (typeof document !== 'undefined') {
    const root = document.documentElement.style;
    root.setProperty('--sf-card-bg', t.card);
    root.setProperty('--sf-text-color', t.text);
    root.setProperty('--sf-dark-bg', t.dark);
    root.setProperty('--wf-hazard-color', t.hazard || '#8bc34a');
  }
}

