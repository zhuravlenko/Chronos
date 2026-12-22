export const CALENDAR_COLORS = [
  { name: 'Inc', hex: '#141414' },
  { name: 'Brick', hex: '#9E2A2B' },
  { name: 'Terracotta', hex: '#B5523A' },
  { name: 'Ochre', hex: '#B8862B' },
  { name: 'Olive', hex: '#5F7032' },
  { name: 'Pine', hex: '#2F6B5E' },
  { name: 'Slate Blue', hex: '#3D5A80' },
  { name: 'Plum', hex: '#6E4A72' },
  { name: 'Dusty Rose', hex: '#B06A78' },
  { name: 'Taupe', hex: '#7A746B' },
];

export const DEFAULT_CALENDAR_COLOR = '#141414';

export function colorTheme(hex) {
  if (!hex || hex.toUpperCase() === DEFAULT_CALENDAR_COLOR) {
    return 'var(--ink)';
  }
  return hex;
}

export function hexToRgba(hex, alpha = 0.16) {
  if (!hex || hex.toUpperCase() === DEFAULT_CALENDAR_COLOR) {
    return `rgba(var(--ink-rgb), ${alpha})`;
  }
  const clean = hex.replace('#', '');
  const full = clean.length === 3
    ? clean.split('').map((c) => c + c).join('')
    : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(20, 20, 20, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
