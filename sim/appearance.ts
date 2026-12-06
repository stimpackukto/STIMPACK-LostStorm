import { isFields } from './content/read.ts';

export interface HeroAppearance {
  readonly physique: number;
  readonly hairStyle: number;
  readonly beardStyle?: number;
  readonly skinTone: number;
  readonly hairColor: number;
  readonly eyeColor: number;
}

export const DEFAULT_APPEARANCE: HeroAppearance = {
  physique: 50, hairStyle: 0, skinTone: 0, hairColor: 0, eyeColor: 0,
};

export type CreatorFrame = 'man' | 'woman';

export interface CreatorStyle {
  readonly id: string;
  readonly label: string;
}

export const CREATOR_HAIR: Readonly<Record<CreatorFrame, readonly CreatorStyle[]>> = {
  man: [
    { id: 'hair_cropped', label: '짧은 머리' },
    { id: 'hair_man_half_tie', label: '반묶음 머리' },
    { id: 'hair_man_quiff', label: '올려 넘긴 머리' },
    { id: 'hair_man_low_tie', label: '낮게 묶은 머리' },
    { id: 'hair_man_long', label: '길게 넘긴 머리' },
  ],
  woman: [
    { id: 'hair_bob', label: '짧은 단발' },
    { id: 'hair_braid', label: '묶음 머리' },
    { id: 'hair_sidepart', label: '옆가르마' },
    { id: 'hair_knot', label: '높게 올린 머리' },
    { id: 'hair_woman_long', label: '긴 웨이브 머리' },
  ],
};

export const CREATOR_BEARD: readonly CreatorStyle[] = [
  { id: 'beard_stubble', label: '짧은 그루터기 수염' },
  { id: 'beard_short', label: '짧은 수염' },
  { id: 'beard_full', label: '풍성한 수염' },
];

export const APPEARANCE_LIMITS: Omit<HeroAppearance, 'hairStyle' | 'beardStyle'> = {
  physique: 100, skinTone: 5, hairColor: 5, eyeColor: 5,
};

export function plainHero(hero: string): hero is CreatorFrame {
  return hero === 'man' || hero === 'woman';
}

function choice(value: unknown, max: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max ? value : 0;
}

export function readAppearance(value: unknown, frame: CreatorFrame): HeroAppearance | undefined {
  if (!isFields(value)) return undefined;
  const size: unknown = value['physique'];
  const beardStyle: number = frame === 'man' ? choice(value['beardStyle'], CREATOR_BEARD.length) : 0;
  return {
    physique: typeof size === 'number' && Number.isFinite(size) ? Math.min(APPEARANCE_LIMITS.physique, Math.max(0, Math.round(size))) : DEFAULT_APPEARANCE.physique,
    hairStyle: choice(value['hairStyle'], CREATOR_HAIR[frame].length),
    ...(beardStyle === 0 ? {} : { beardStyle }),
    skinTone: choice(value['skinTone'], APPEARANCE_LIMITS.skinTone),
    hairColor: choice(value['hairColor'], APPEARANCE_LIMITS.hairColor),
    eyeColor: choice(value['eyeColor'], APPEARANCE_LIMITS.eyeColor),
  };
}
