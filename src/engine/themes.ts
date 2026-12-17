export type ThemeId = 'abyss' | 'reef' | 'aurora' | 'hydro';

export interface MarineTheme {
  id: ThemeId;
  name: string;
  tagline: string;
  bgBase: string;
  bgDeep: string;
  surface: string;
  surfaceAlt: string;
  sidebarBg: string;
  border: string;
  accent: string; // Primary luminous accent
  accent2: string; // Secondary iridescent complement
  accent3: string; // Tertiary warm/contrast highlight
  accentTextOnFill: string;
  swatches: [string, string, string];
  canvasTop: string;
  canvasBottom: string;
  causticColor: string;
}

export const MARINE_THEMES: Record<ThemeId, MarineTheme> = {
  abyss: {
    id: 'abyss',
    name: 'Bioluminescent Abyss',
    tagline: 'Deep indigo trench · Seafoam cyan · Iris violet',
    bgBase: '#06091A',
    bgDeep: '#0B1230',
    surface: '#0E1838',
    surfaceAlt: '#15224D',
    sidebarBg: '#080D24',
    border: 'rgba(139, 92, 246, 0.24)',
    accent: '#22F3E4',
    accent2: '#A78BFA',
    accent3: '#38BDF8',
    accentTextOnFill: '#050918',
    swatches: ['#22F3E4', '#A78BFA', '#38BDF8'],
    canvasTop: '#08102D',
    canvasBottom: '#13163D',
    causticColor: 'rgba(34, 243, 228, 0.08)',
  },
  reef: {
    id: 'reef',
    name: 'Coral Reef Twilight',
    tagline: 'Nocturnal plum · Electric turquoise · Reef coral',
    bgBase: '#0E091B',
    bgDeep: '#181030',
    surface: '#1C1338',
    surfaceAlt: '#261A4A',
    sidebarBg: '#120B24',
    border: 'rgba(255, 107, 139, 0.24)',
    accent: '#14F1D9',
    accent2: '#FF6B8B',
    accent3: '#FFB84D',
    accentTextOnFill: '#0E091B',
    swatches: ['#14F1D9', '#FF6B8B', '#FFB84D'],
    canvasTop: '#160E30',
    canvasBottom: '#27143A',
    causticColor: 'rgba(255, 107, 139, 0.08)',
  },
  aurora: {
    id: 'aurora',
    name: 'Arctic Aurora',
    tagline: 'Glacial fjord · Northern mint · Polar lilac',
    bgBase: '#041219',
    bgDeep: '#08202B',
    surface: '#0B2836',
    surfaceAlt: '#113749',
    sidebarBg: '#061822',
    border: 'rgba(46, 242, 178, 0.22)',
    accent: '#2EF2B2',
    accent2: '#38D9FF',
    accent3: '#C084FC',
    accentTextOnFill: '#041219',
    swatches: ['#2EF2B2', '#38D9FF', '#C084FC'],
    canvasTop: '#061D2A',
    canvasBottom: '#0E2D3D',
    causticColor: 'rgba(46, 242, 178, 0.08)',
  },
  hydro: {
    id: 'hydro',
    name: 'Hydrothermal Vent',
    tagline: 'Volcanic basalt · Molten amber · Abyssal cyan',
    bgBase: '#0B0B12',
    bgDeep: '#151320',
    surface: '#1A1728',
    surfaceAlt: '#241F36',
    sidebarBg: '#0F0D18',
    border: 'rgba(255, 159, 28, 0.24)',
    accent: '#FF9F1C',
    accent2: '#00E5FF',
    accent3: '#FF4D6D',
    accentTextOnFill: '#0B0B12',
    swatches: ['#FF9F1C', '#00E5FF', '#FF4D6D'],
    canvasTop: '#161124',
    canvasBottom: '#23172B',
    causticColor: 'rgba(255, 159, 28, 0.08)',
  },
};

export const THEME_LIST: MarineTheme[] = [
  MARINE_THEMES.abyss,
  MARINE_THEMES.reef,
  MARINE_THEMES.aurora,
  MARINE_THEMES.hydro,
];
