export interface GreyTextureTheme {
  id: string;
  name: string;
  baseHex: string;
  styleLabel: string;
  description: string;
}

export const GREY_TEXTURE_THEMES: GreyTextureTheme[] = [
  {
    id: 'carbon-mesh',
    name: '1. Carbon Micro-Mesh',
    baseHex: '#2B2C30',
    styleLabel: 'Classic Dark Charcoal',
    description: 'Fine 4px micro-dot carbon weave matching the classic directory aesthetic.',
  },
  {
    id: 'obsidian-slate',
    name: '2. Obsidian Slate Weave',
    baseHex: '#222428',
    styleLabel: 'Deep Charcoal Twill',
    description: 'Deeper obsidian-grey tone with subtle diagonal luxury twill texture.',
  },
  {
    id: 'graphite-linen',
    name: '3. Graphite Linen',
    baseHex: '#32343A',
    styleLabel: 'Mid-Dark Fabric',
    description: 'Balanced mid-dark grey with crisp horizontal and vertical linen threads.',
  },
  {
    id: 'gunmetal-steel',
    name: '4. Gunmetal Brushed',
    baseHex: '#2E3138',
    styleLabel: 'Cool Metallic Grey',
    description: 'Cool gunmetal slate with fine horizontal brushed metallic grain.',
  },
  {
    id: 'anthracite-pique',
    name: '5. Anthracite Pique',
    baseHex: '#26282C',
    styleLabel: 'Diamond Micro-Grid',
    description: 'Rich anthracite grey with tight diamond micro-dot relief.',
  },
  {
    id: 'smoked-asphalt',
    name: '6. Smoked Asphalt Matte',
    baseHex: '#36383E',
    styleLabel: 'Stone Matte Stipple',
    description: 'Soft smoked stone-grey with fine mineral stipple grain.',
  },
  {
    id: 'charcoal-honeycomb',
    name: '7. Charcoal Honeycomb',
    baseHex: '#282A2E',
    styleLabel: 'Hex Lattice Grain',
    description: 'Dark charcoal grey with subtle geometric honeycomb micro-lattice.',
  },
  {
    id: 'steel-twill',
    name: '8. Steel Twill Diagonal',
    baseHex: '#303238',
    styleLabel: 'Tailored Diagonal',
    description: 'Mid charcoal grey with crisp 45-degree fine tailoring twill lines.',
  },
  {
    id: 'iron-velvet',
    name: '9. Iron Slate Velvet',
    baseHex: '#242529',
    styleLabel: 'Soft Velvet Matte',
    description: 'Deep iron-grey velvet surface with subtle cross-grain shading.',
  },
  {
    id: 'pewter-grid',
    name: '10. Pewter Carbon Grid',
    baseHex: '#3A3C42',
    styleLabel: 'Lighter Pewter Mesh',
    description: 'Brighter pewter-grey tone with crisp dark carbon micro-grid contrast.',
  },
];

const BG_THEME_STORAGE_KEY = 'serenespace_bg_texture_v2';

export function getSavedGreyThemeId(): string {
  try {
    const saved = window.localStorage.getItem(BG_THEME_STORAGE_KEY);
    if (saved && GREY_TEXTURE_THEMES.some((t) => t.id === saved)) {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return 'obsidian-slate';
}

export function applyGreyTheme(themeId: string): string {
  const valid = GREY_TEXTURE_THEMES.some((t) => t.id === themeId) ? themeId : 'obsidian-slate';
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.bgTheme = valid;
  }
  try {
    window.localStorage.setItem(BG_THEME_STORAGE_KEY, valid);
  } catch {
    // Ignore storage access errors
  }
  return valid;
}
