export interface ThemePalette {
  mode: 'light' | 'dark';
  primary: string;
  primarySoft: string;
  teal: string;
  tealSoft: string;
  accentOrange: string;
  accentOrangeSoft: string;
  background: string;
  surface: string;
  surfaceElevated: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
  success: string;
  warning: string;
  danger: string;
  dangerSoft: string;
  tabBarBg: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  primary: '#0F3D73',
  primarySoft: '#E6EFF8',
  teal: '#0D9488',
  tealSoft: '#E6F7F5',
  accentOrange: '#EA580C',
  accentOrangeSoft: '#FFF0E6',
  background: '#F4F6F9',
  surface: '#FFFFFF',
  surfaceElevated: '#F8FAFC',
  textPrimary: '#0F172A',
  textSecondary: '#475569',
  border: '#E2E8F0',
  success: '#15803D',
  warning: '#B45309',
  danger: '#DC2626',
  dangerSoft: '#FEF2F2',
  tabBarBg: '#FFFFFF',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  primary: '#3B82F6',
  primarySoft: '#172554',
  teal: '#14B8A6',
  tealSoft: '#0F2926',
  accentOrange: '#FB923C',
  accentOrangeSoft: '#3B1D0E',
  background: '#0B1220',
  surface: '#111A2E',
  surfaceElevated: '#18243E',
  textPrimary: '#F8FAFC',
  textSecondary: '#CBD5E1',
  border: '#23324F',
  success: '#22C55E',
  warning: '#F59E0B',
  danger: '#EF4444',
  dangerSoft: '#3B1219',
  tabBarBg: '#111A2E',
};

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 14,
  lg: 20,
  xl: 28,
} as const;

export const RADIUS = {
  sm: 8,
  md: 12,
  lg: 18,
  pill: 999,
} as const;
