export type HairStyle = 'spiky' | 'bob' | 'ponytail' | 'twintails' | 'wavy';
export type BackpackStyle = 'none' | 'explorer' | 'satchel' | 'wings';
export type AccessoryStyle =
  | 'none'
  | 'glasses'
  | 'scarf_star'
  | 'cat_ears'
  | 'headphones'
  | 'wizard_hat'
  | 'halo';

export interface PlayerAppearance {
  hairStyle: HairStyle;
  hairColor: number;
  outfitColor: number;
  skinTone: string;
  cloakColor: number;
  backpackStyle: BackpackStyle;
  accessory: AccessoryStyle;
}

export interface CosmeticItem {
  id: string;
  slot: 'backpack' | 'accessory';
  value: BackpackStyle | AccessoryStyle;
  name: string;
  nameId: string;
  price: number;
  swatchHex: string;
  starter?: boolean;
  description: string;
}

export const HAIR_STYLES: ReadonlyArray<{ id: HairStyle; label: string; labelId: string }> = [
  { id: 'spiky', label: 'Spiky', labelId: 'Runcing' },
  { id: 'bob', label: 'Bob', labelId: 'Bob' },
  { id: 'ponytail', label: 'Ponytail', labelId: 'Kuncir' },
  { id: 'twintails', label: 'Twintails', labelId: 'Kuncir Dua' },
  { id: 'wavy', label: 'Wavy', labelId: 'Bergelombang' },
];

export const HAIR_COLORS: ReadonlyArray<{ label: string; hex: number; css: string }> = [
  { label: 'Espresso', hex: 0x3b261d, css: '#3b261d' },
  { label: 'Amber', hex: 0xb4622b, css: '#b4622b' },
  { label: 'Sakura', hex: 0xe67da5, css: '#e67da5' },
  { label: 'Sky Blue', hex: 0x4f91e0, css: '#4f91e0' },
  { label: 'Midnight', hex: 0x262d47, css: '#262d47' },
  { label: 'Silver', hex: 0xd8dee9, css: '#d8dee9' },
  { label: 'Emerald', hex: 0x2f855a, css: '#2f855a' },
  { label: 'Honey Gold', hex: 0xe6b446, css: '#e6b446' },
];

export const OUTFIT_COLORS: ReadonlyArray<{ label: string; hex: number; css: string }> = [
  { label: 'Cobalt', hex: 0x2563eb, css: '#2563eb' },
  { label: 'Coral', hex: 0xe05d4f, css: '#e05d4f' },
  { label: 'Forest', hex: 0x2f855a, css: '#2f855a' },
  { label: 'Violet', hex: 0x6d4aff, css: '#6d4aff' },
  { label: 'Teal', hex: 0x0e7490, css: '#0e7490' },
  { label: 'Sunburst', hex: 0xd9921c, css: '#d9921c' },
  { label: 'Rosewood', hex: 0xb83b68, css: '#b83b68' },
  { label: 'Ivory', hex: 0xe9e4da, css: '#e9e4da' },
];

export const SKIN_TONES: ReadonlyArray<{ label: string; css: string }> = [
  { label: 'Porcelain', css: '#ffe8d8' },
  { label: 'Peach', css: '#ffe2cb' },
  { label: 'Warm', css: '#f2cba7' },
  { label: 'Honey', css: '#d9a477' },
  { label: 'Tan', css: '#b97e52' },
  { label: 'Espresso', css: '#8a5837' },
];

/**
 * 7 unlockable shop cosmetics (2 free starter items + 5 affordable coin unlocks).
 */
export const SHOP_COSMETICS: readonly CosmeticItem[] = [
  {
    id: 'backpack_explorer',
    slot: 'backpack',
    value: 'explorer',
    name: 'Explorer Pack',
    nameId: 'Tas Penjelajah',
    price: 0,
    swatchHex: '#9c6638',
    starter: true,
    description: 'Leather travel pack with brass straps.',
  },
  {
    id: 'acc_glasses',
    slot: 'accessory',
    value: 'glasses',
    name: 'Scholar Glasses',
    nameId: 'Kacamata Cendekia',
    price: 0,
    swatchHex: '#334155',
    starter: true,
    description: 'Round wire-frame reading glasses.',
  },
  {
    id: 'acc_scarf_star',
    slot: 'accessory',
    value: 'scarf_star',
    name: 'Starry Scarf Clip',
    nameId: 'Jepit Bintang',
    price: 25,
    swatchHex: '#fbbf24',
    description: 'Glowing golden star pinned to your hair.',
  },
  {
    id: 'acc_cat_ears',
    slot: 'accessory',
    value: 'cat_ears',
    name: 'Cozy Cat Ears',
    nameId: 'Telinga Kucing',
    price: 35,
    swatchHex: '#f472b6',
    description: 'Playful spring-bouncing anime ears.',
  },
  {
    id: 'acc_headphones',
    slot: 'accessory',
    value: 'headphones',
    name: 'Studio Headphones',
    nameId: 'Headphone Studio',
    price: 45,
    swatchHex: '#38bdf8',
    description: 'Sleek cushioned listening headphones.',
  },
  {
    id: 'acc_wizard_hat',
    slot: 'accessory',
    value: 'wizard_hat',
    name: 'Academy Hat',
    nameId: 'Topi Akademi',
    price: 55,
    swatchHex: '#6d4aff',
    description: 'Pointed scholar hat with gold band.',
  },
  {
    id: 'acc_halo',
    slot: 'accessory',
    value: 'halo',
    name: 'Celestial Halo',
    nameId: 'Halo Langit',
    price: 80,
    swatchHex: '#fde047',
    description: 'Floating golden ring from Sky Island.',
  },
];

export const FREE_STARTER_IDS: string[] = SHOP_COSMETICS.filter((c) => c.starter).map((c) => c.id);

export const DEFAULT_APPEARANCE: PlayerAppearance = {
  hairStyle: 'spiky',
  hairColor: 0x3b261d,
  outfitColor: 0x2563eb,
  skinTone: '#ffe2cb',
  cloakColor: 0xe05d4f,
  backpackStyle: 'explorer',
  accessory: 'none',
};

export interface AchievementDef {
  id: string;
  title: string;
  titleId: string;
  description: string;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first_word',
    title: 'Word Collector',
    titleId: 'Kolektor Kata',
    description: 'Learn your first English phrase.',
  },
  {
    id: 'first_quest',
    title: 'First Steps',
    titleId: 'Langkah Pertama',
    description: 'Complete any mentor quest.',
  },
  {
    id: 'fashion_explorer',
    title: 'Style Star',
    titleId: 'Bintang Gaya',
    description: 'Unlock or customize your look.',
  },
  {
    id: 'world_traveler',
    title: 'World Traveler',
    titleId: 'Penjelajah Dunia',
    description: 'Visit all 5 regions of English World.',
  },
  {
    id: 'scholar',
    title: 'Rising Scholar',
    titleId: 'Pelajar Berprestasi',
    description: 'Complete 3 mentor quests.',
  },
  {
    id: 'sky_master',
    title: 'Sky Master',
    titleId: 'Master Langit',
    description: 'Complete all 6 mentor quests.',
  },
];

export function evaluateNewAchievements(
  currentUnlocked: string[],
  ctx: {
    learnedVocabCount: number;
    completedNpcCount: number;
    visitedRegionsCount: number;
    customized: boolean;
  },
): AchievementDef[] {
  const fresh: AchievementDef[] = [];
  const check = (id: string, condition: boolean) => {
    if (!condition || currentUnlocked.includes(id)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) fresh.push(def);
  };
  check('first_word', ctx.learnedVocabCount >= 1);
  check('first_quest', ctx.completedNpcCount >= 1);
  check('fashion_explorer', ctx.customized);
  check('world_traveler', ctx.visitedRegionsCount >= 5);
  check('scholar', ctx.completedNpcCount >= 3);
  check('sky_master', ctx.completedNpcCount >= 6);
  return fresh;
}
