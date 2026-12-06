import type { ChartGroup, Content, EmpoweredMod, ModOp, SkillMod, SkillModField, SkillTarget, StatId, StatMod } from './content/types.ts';

const RATIO_STATS: ReadonlySet<StatId> = new Set<StatId>(['damagePercent', 'attackSpeed', 'critChance', 'critMultiplier', 'goldFind', 'stormResist', 'frostResist']);
const DECIMAL_STATS: ReadonlySet<StatId> = new Set<StatId>(['lifeRegen', 'manaRegen']);

const STAT_LABELS: Readonly<Record<StatId, string>> = {
  maxLife: '최대 생명력',
  maxMana: '최대 마나',
  lifeRegen: '초당 생명력 재생',
  manaRegen: '초당 마나 재생',
  damageMin: '최소 피해량',
  damageMax: '최대 피해량',
  damagePercent: '피해량',
  attackSpeed: '공격 속도',
  critChance: '치명타 확률',
  critMultiplier: '치명타 피해량',
  moveSpeed: '이동 속도',
  armour: '방어력',
  goldFind: '골드 획득량',
  stormResist: '폭풍 저항',
  frostResist: '냉기 저항',
};

export function statLabel(stat: StatId): string {
  return STAT_LABELS[stat];
}

export function isRatio(stat: StatId, op: ModOp): boolean {
  return op === 'percent' || RATIO_STATS.has(stat);
}

export function roundStat(stat: StatId, op: ModOp, value: number): number {
  if (isRatio(stat, op)) return Math.round(value * 100) / 100;
  if (DECIMAL_STATS.has(stat)) return Math.round(value * 10) / 10;
  return Math.round(value);
}

export function describeMod(mod: StatMod): string {
  const sign: string = mod.value < 0 ? '−' : '+';
  const size: number = Math.abs(mod.value);
  if (isRatio(mod.stat, mod.op)) return `${sign}${Math.round(size * 100)}% ${statLabel(mod.stat)}`;
  return `${sign}${size} ${statLabel(mod.stat)}`;
}

export function describeExactMod(mod: StatMod): string {
  if (!isRatio(mod.stat, mod.op)) return describeMod(mod);
  const sign: string = mod.value < 0 ? '−' : '+';
  return `${sign}${Number((Math.abs(mod.value) * 100).toFixed(1))}% ${statLabel(mod.stat)}`;
}

function targetName(content: Content, target: SkillTarget): string {
  if (target.type === 'skill') return content.skills.get(target.skill)?.name ?? target.skill;
  return content.chart.groups.find((group: ChartGroup): boolean => group.id === target.group)?.name ?? target.group;
}

interface FieldWords {
  readonly word: string;
  readonly count: boolean;
}

const FIELD_WORDS: Readonly<Record<SkillModField, FieldWords>> = {
  damagePercent: { word: '피해량', count: false },
  areaPercent: { word: '범위', count: false },
  rangePercent: { word: '사거리', count: false },
  durationPercent: { word: '지속시간', count: false },
  cooldownPercent: { word: '재사용 대기시간', count: false },
  manaCostPercent: { word: '마나 소모량', count: false },
  knockbackPercent: { word: '밀쳐내기', count: false },
  staggerPercent: { word: '경직', count: false },
  projectiles: { word: '투사체 수', count: true },
  pierce: { word: '관통 횟수', count: true },
  chains: { word: '연쇄 횟수', count: true },
  chainFalloff: { word: '연쇄 피해 감소율', count: false },
  momentumCapPercent: { word: '기세 최대치', count: false },
  momentumGracePercent: { word: '기세 유지시간', count: false },
  momentumSteadyPercent: { word: '자세 유지에 필요한 기세', count: false },
  lifePerHit: { word: '타격당 생명력 회복', count: true },
  lifeOnHit: { word: '적중 시 생명력 회복', count: true },
  leech: { word: '생명력 흡수', count: false },
  echo: { word: '메아리', count: false },
  pull: { word: '끌어당기기', count: true },
  spread: { word: '도 확산 각도', count: true },
  forkLength: { word: 'm 갈라진 봉합선 길이', count: true },
};

export function describeEmpoweredMod(mod: EmpoweredMod): string {
  const sign: string = mod.value < 0 ? '-' : '+';
  const size: number = Math.abs(mod.value);
  const words: FieldWords = FIELD_WORDS[mod.field];
  const amount: string = words.count ? String(size) : `${Math.round(size * 100)}%`;
  return `${sign}${amount} ${words.word}`;
}

export function describeSkillMod(content: Content, mod: SkillMod): string {
  return `${describeEmpoweredMod(mod)} (${targetName(content, mod.target)})`;
}
