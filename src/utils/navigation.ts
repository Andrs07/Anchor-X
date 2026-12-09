import type { ActiveTab } from '../types';

export type NavItemId = Exclude<ActiveTab, 'settings'>;

export interface NavLayout {
  bottom: NavItemId[];
  drawer: NavItemId[];
}

export const ALL_NAV_IDS: NavItemId[] = [
  'home',
  'bank',
  'stats',
  'starred',
  'emergency',
  'certs',
  'tools',
  'guide',
  'glossary',
  'import'
];

export const DEFAULT_NAV_LAYOUT: NavLayout = {
  bottom: ['home', 'bank', 'stats', 'starred'],
  drawer: ['emergency', 'certs', 'tools', 'guide', 'glossary', 'import']
};

const STORAGE_KEY = 'anchor_nav_layout_v1';

export function loadNavLayout(): NavLayout {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_NAV_LAYOUT;
    const parsed = JSON.parse(raw) as Partial<NavLayout>;
    if (!Array.isArray(parsed.bottom) || !Array.isArray(parsed.drawer)) {
      return DEFAULT_NAV_LAYOUT;
    }
    const validSet = new Set<NavItemId>(ALL_NAV_IDS);
    const seen = new Set<NavItemId>();
    const bottom: NavItemId[] = [];
    const drawer: NavItemId[] = [];

    for (const id of parsed.bottom) {
      if (validSet.has(id) && !seen.has(id) && bottom.length < 5) {
        bottom.push(id);
        seen.add(id);
      }
    }
    for (const id of parsed.drawer) {
      if (validSet.has(id) && !seen.has(id)) {
        drawer.push(id);
        seen.add(id);
      }
    }
    for (const id of ALL_NAV_IDS) {
      if (!seen.has(id)) {
        if (bottom.length < 5) bottom.push(id);
        else drawer.push(id);
        seen.add(id);
      }
    }
    if (bottom.length === 0) return DEFAULT_NAV_LAYOUT;
    return { bottom, drawer };
  } catch {
    return DEFAULT_NAV_LAYOUT;
  }
}

export function saveNavLayout(layout: NavLayout): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(layout));
  } catch {
    // ignore storage errors
  }
}
