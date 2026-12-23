export type StylePreference =
  | 'feminine'
  | 'masculine'
  | 'unisex'
  | 'traditional'
  | 'western'
  | 'fusion';

export type GarmentCategory =
  | 'tops'
  | 'bottoms'
  | 'dresses'
  | 'ethnic'
  | 'outerwear'
  | 'shoes'
  | 'accessories';

export type Season = 'Spring' | 'Summer' | 'Autumn' | 'Winter' | 'All Seasons';

export type Occasion =
  | 'Casual'
  | 'Work'
  | 'College'
  | 'Party'
  | 'Festive'
  | 'Wedding'
  | 'Date Night'
  | 'Travel'
  | 'Athleisure';

export type Mood =
  | 'Relaxed'
  | 'Playful'
  | 'Sharp'
  | 'Minimal'
  | 'Bold'
  | 'Cozy'
  | 'Fusion';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  stylePreferences: StylePreference[];
  consentGiven: boolean;
  consentAt: unknown | null;
  hasFullBodyPhoto: boolean;
  onboardingComplete: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Garment {
  id: string;
  ownerId: string;
  title: string;
  category: GarmentCategory;
  color: string;
  secondaryColor: string;
  pattern: string;
  fabric: string;
  seasons: Season[];
  occasions: Occasion[];
  imageUrl: string;
  notes: string;
  safetyStatus: 'approved';
  wearCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Outfit {
  id: string;
  ownerId: string;
  title: string;
  garmentIds: string[];
  occasion: Occasion;
  mood: Mood;
  stylingNote: string;
  trendHighlight: string;
  missingNotice: string;
  weatherLabel: string;
  liked: boolean;
  disliked: boolean;
  saved: boolean;
  swappedCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WeatherSnapshot {
  tempC: number;
  feelsLikeC: number;
  condition: string;
  isRainy: boolean;
  humidity: number;
  locationLabel: string;
  seasonHint: Season;
}

export interface TrendItem {
  id: string;
  title: string;
  season: Season;
  keywords: string[];
  palettes: string[];
  summary: string;
}

export interface TrendsPayload {
  updatedAt: string;
  source: string;
  trends: TrendItem[];
}

export interface StyledOutfitResponse {
  title: string;
  garmentIds: string[];
  stylingNote: string;
  trendHighlight: string;
  missingNotice: string;
  colorHarmony: string;
}

export interface AnalyzedGarmentResult {
  safe: boolean;
  isClothing: boolean;
  safetyReason: string;
  title: string;
  category: GarmentCategory;
  color: string;
  secondaryColor: string;
  pattern: string;
  fabric: string;
  seasons: Season[];
  occasions: Occasion[];
  notes: string;
}

export const STYLE_PREFERENCE_OPTIONS: {
  id: StylePreference;
  label: string;
  subtitle: string;
}[] = [
  { id: 'feminine', label: 'Feminine', subtitle: 'Fluid drapes & soft lines' },
  { id: 'masculine', label: 'Masculine', subtitle: 'Structured & tailored cuts' },
  { id: 'unisex', label: 'Unisex', subtitle: 'Relaxed everyday silhouettes' },
  { id: 'traditional', label: 'Traditional', subtitle: 'Ethnic & heritage weaves' },
  { id: 'western', label: 'Western', subtitle: 'Denim, knits & modern basics' },
  { id: 'fusion', label: 'Fusion', subtitle: 'Classic craft meets streetwear' },
];

export const GARMENT_CATEGORIES: { id: GarmentCategory; label: string }[] = [
  { id: 'tops', label: 'Tops' },
  { id: 'bottoms', label: 'Bottoms' },
  { id: 'dresses', label: 'Dresses' },
  { id: 'ethnic', label: 'Ethnic Wear' },
  { id: 'outerwear', label: 'Outerwear' },
  { id: 'shoes', label: 'Shoes' },
  { id: 'accessories', label: 'Accessories' },
];

export const SEASONS: Season[] = ['Spring', 'Summer', 'Autumn', 'Winter', 'All Seasons'];

export const OCCASIONS: Occasion[] = [
  'Casual',
  'Work',
  'College',
  'Party',
  'Festive',
  'Wedding',
  'Date Night',
  'Travel',
  'Athleisure',
];

export const MOODS: { id: Mood; subtitle: string }[] = [
  { id: 'Relaxed', subtitle: 'Easygoing & breathable' },
  { id: 'Playful', subtitle: 'Bright color & energy' },
  { id: 'Sharp', subtitle: 'Crisp & put-together' },
  { id: 'Minimal', subtitle: 'Quiet tonal balance' },
  { id: 'Bold', subtitle: 'Statement contrast' },
  { id: 'Cozy', subtitle: 'Layered & comfortable' },
  { id: 'Fusion', subtitle: 'Classic meets modern' },
];

export const PRESET_CITIES: { label: string; lat: number; lon: number }[] = [
  { label: 'Mumbai', lat: 19.076, lon: 72.8777 },
  { label: 'Bengaluru', lat: 12.9716, lon: 77.5946 },
  { label: 'Delhi', lat: 28.6139, lon: 77.209 },
  { label: 'London', lat: 51.5072, lon: -0.1276 },
  { label: 'New York', lat: 40.7128, lon: -74.006 },
  { label: 'Tokyo', lat: 35.6762, lon: 139.6503 },
];

export const PATTERNS = [
  'Solid',
  'Striped',
  'Floral',
  'Checked',
  'Printed',
  'Embroidered',
  'Textured',
  'Graphic',
];

export const HERO_IMAGE_PATH = '/src/assets/images/stylespin_hero_1798021861772.jpg';

export const STARTER_GARMENTS: Omit<Garment, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>[] = [
  {
    title: 'Ivory Linen Button-Down',
    category: 'tops',
    color: 'Ivory',
    secondaryColor: '',
    pattern: 'Solid',
    fabric: 'Linen',
    seasons: ['Spring', 'Summer'],
    occasions: ['Casual', 'Work', 'Travel'],
    imageUrl: '/src/assets/images/sample_linen_shirt_1798021867252.jpg',
    notes: 'Easy base layer for trousers, skirts, or open over a tee.',
    safetyStatus: 'approved',
    wearCount: 0,
  },
  {
    title: 'Indigo Denim Jacket',
    category: 'outerwear',
    color: 'Indigo',
    secondaryColor: 'Silver',
    pattern: 'Solid',
    fabric: 'Denim',
    seasons: ['Spring', 'Autumn', 'All Seasons'],
    occasions: ['Casual', 'College', 'Travel'],
    imageUrl: '/src/assets/images/sample_denim_jacket_1798021862313.jpg',
    notes: 'Pairs cleanly with neutral shirts and bright kurtas for a fusion look.',
    safetyStatus: 'approved',
    wearCount: 0,
  },
  {
    title: 'Marigold Embroidered Kurta',
    category: 'ethnic',
    color: 'Marigold',
    secondaryColor: 'White',
    pattern: 'Embroidered',
    fabric: 'Cotton',
    seasons: ['Spring', 'Summer', 'Autumn'],
    occasions: ['Festive', 'Casual', 'College'],
    imageUrl: '/src/assets/images/sample_marigold_kurta_1798021863486.jpg',
    notes: 'Dress up with festive bottoms or layer under denim for everyday fusion.',
    safetyStatus: 'approved',
    wearCount: 0,
  },
  {
    title: 'Off-White Gum-Sole Sneakers',
    category: 'shoes',
    color: 'Off-White',
    secondaryColor: 'Caramel',
    pattern: 'Solid',
    fabric: 'Leather',
    seasons: ['All Seasons'],
    occasions: ['Casual', 'College', 'Travel'],
    imageUrl: '/src/assets/images/sample_white_sneakers_1798021863756.jpg',
    notes: 'Balances both structured tailoring and relaxed fusion silhouettes.',
    safetyStatus: 'approved',
    wearCount: 0,
  },
];

export function sanitizeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}
