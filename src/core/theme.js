// "Rhythm bars" palettes, Day and Night. Spec §8.
export const PALETTES = {
  day: {
    bg: '#f4f2ee', text: '#24303a', muted: '#8a929a', soft: '#5b6872', chip: '#e7e3db', accent: '#2f5a72', onAccent: '#f4f2ee',
    warm: '#a86b3c', warmFrom: '#d7b88c', warmTo: '#a86b3c', coolFrom: '#9db7c4', coolTo: '#2f5a72',
    track: '#e2ded6', ring: '#cfc9bd', nav: '#fbfaf8', sheet: '#fbfaf8', line: '#e2ded6',
  },
  night: {
    bg: '#1b2027', text: '#e4e8ec', muted: '#7f8994', soft: '#9aa4ae', chip: '#262d36', accent: '#d3a66f', onAccent: '#1b2027',
    warm: '#d3a66f', warmFrom: '#a87a45', warmTo: '#e0b47c', coolFrom: '#3f6378', coolTo: '#7fa6bd',
    track: '#2a323c', ring: '#3a434e', nav: '#20262e', sheet: '#232a33', line: '#2a323c',
  },
};

export const resolveAppearance = (setting, prefersDark) =>
  setting === 'day' || setting === 'night' ? setting : prefersDark ? 'night' : 'day';

// First paint, before IndexedDB loads: the cached *setting* resolved against the phone right now.
export const launchMode = (cachedSetting, prefersDark) => resolveAppearance(cachedSetting ?? 'auto', prefersDark);

const kebab =(k) => k.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`);

// Browser only: paint the palette onto <html> and the status bar, and remember the *setting*
// (auto/day/night) so the next launch can resolve it before IndexedDB loads.
export function applyAppearance(mode, setting = mode) {
  const p = PALETTES[mode] ?? PALETTES.day;
  const root = document.documentElement;
  for (const [k, v] of Object.entries(p)) root.style.setProperty(`--${kebab(k)}`, v);
  root.style.colorScheme = mode === 'night' ? 'dark' : 'light';
  root.dataset.mode = mode;
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', p.bg);
  try { localStorage.setItem('rhythm-appearance', setting); } catch {}
}
