export const colors = {
  primary: '#238354',
  primaryDark: '#0E3A23',
  primaryDeep: '#072112',
  primarySoft: '#DCFCE7',
  primaryMid: '#3FBF7F',
  accent: '#F45D05',
  accentSoft: '#FFF1E0',
  danger: '#C0392B',
  dangerSoft: '#FDECEA',
  warning: '#B7791F',
  warningSoft: '#FEF3C7',
  info: '#2563EB',
  infoSoft: '#DBEAFE',
  bg: '#F3F7F4',
  card: '#FFFFFF',
  text: '#10241A',
  textSoft: '#3F5548',
  muted: '#6B7F73',
  border: '#E1E8E4',
  input: '#F7FAF8',
  white: '#FFFFFF',
  black: '#000000',
  overlay: 'rgba(7, 33, 18, 0.55)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 18,
  xl: 24,
  pill: 999,
};

export const shadow = {
  card: {
    shadowColor: '#0E3A23',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  raised: {
    shadowColor: '#0E3A23',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
} as const;

export function toneFor(value: string): { bg: string; fg: string } {
  const v = (value || '').toLowerCase();
  if (['present', 'paid', 'approved', 'verified', 'completed', 'registered', 'active'].includes(v)) {
    return { bg: colors.primarySoft, fg: colors.primaryDark };
  }
  if (['late', 'partial', 'pending', 'ongoing', 'scheduled', 'excused'].includes(v)) {
    return { bg: colors.warningSoft, fg: colors.warning };
  }
  if (['absent', 'unpaid', 'denied', 'rejected', 'canceled', 'voided', 'inactive'].includes(v)) {
    return { bg: colors.dangerSoft, fg: colors.danger };
  }
  return { bg: colors.input, fg: colors.textSoft };
}
