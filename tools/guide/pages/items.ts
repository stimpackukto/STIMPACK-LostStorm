import type { AffixDef, DropLean, MonsterDef, FamilyDef, ItemBaseDef, ItemSlot, RarityDef, SkillDef, StatId, WeaponGroup, ZoneDef } from '../../../sim/content/types.ts';
import { ITEM_SLOTS } from '../../../sim/content/types.ts';
import { statLabel } from '../../../sim/stat-text.ts';
import { ARMOUR_HALF_POINT, armourReduction } from '../../../sim/stats.ts';
import type { GuideData } from '../data.ts';
import { capPercent, SLOT_NAMES, statAmount, statCap } from '../facts.ts';
import { decimal, esc, link, list, para, percent, section, table } from '../html.ts';
import { familyPieces, leanWeapons, leanZones, legendaryShare, placesFor } from '../legendaries.ts';
import { whereLikely } from './build-page.ts';
import type { PageBody } from '../layout.ts';

const STAT_MEANINGS: Readonly<Record<StatId, string>> = {
  maxLife: '쓰러지기 전까지 버틸 수 있는 피해량입니다.',
  maxMana: '스킬 사용에 소모할 수 있는 최대 마나입니다.',
  lifeRegen: '전투 여부와 관계없이 매초 회복되는 생명력입니다.',
  manaRegen: '매초 회복되는 마나입니다.',
  damageMin: '최소 피해량입니다. 모든 스킬의 공격에 적용됩니다.',
  damageMax: '최대 피해량입니다. 모든 스킬의 공격에 적용됩니다.',
  damagePercent: '모든 스킬에 적용되는 추가 피해량입니다.',
  attackSpeed: '무기를 휘두르거나 발사하는 속도입니다. 주문 시전 속도에는 영향을 주지 않습니다.',
  critChance: '공격이 치명타로 적중할 확률입니다.',
  critMultiplier: '치명타에 적용되는 피해 배율입니다.',
  moveSpeed: '이동 속도입니다.',
  armour: '받는 피해를 일정 비율 감소시킵니다.',
  goldFind: '획득 골드량을 증가시킵니다.',
  stormResist: '방어력 적용 후 폭풍 피해를 추가로 감소시킵니다.',
  frostResist: '방어력 적용 후 냉기 피해를 추가로 감소시킵니다.',
};

function capNote(data: GuideData, stat: StatId): string {
  if (stat === 'armour') return `최대 ${percent(data.content.player.resistance.armourCap)} 감소, 방어력 ${ARMOUR_HALF_POINT}일 때 ${percent(armourReduction(ARMOUR_HALF_POINT, data.content.player.resistance.armourCap))} 감소`;
  if (stat === 'stormResist' || stat === 'frostResist') return `최대 ${percent(data.content.player.resistance.cap)}`;
  const cap: number | null = statCap(data, stat);
  if (cap === null) return '';
  if (stat === 'moveSpeed') return '최대 이동 속도 제한';
  return `최대 ${capPercent(data, stat)}`;
}

function rarityRows(data: GuideData): string[][] {
  const total: number = data.content.rarities.reduce((sum: number, rarity: RarityDef): number => sum + rarity.weight, 0);
  return data.content.rarities.map((rarity: RarityDef): string[] => [
    `<span style="color: ${esc(rarity.color)}">${esc(rarity.name)}</span>`,
    percent(rarity.weight / total),
    rarity.affixMax === 0 ? '없음' : rarity.affixMin === rarity.affixMax ? String(rarity.affixMin) : `${rarity.affixMin}~${rarity.affixMax}`,
  ]);
}

function familyName(data: GuideData, id: string): string {
  return data.content.families.get(id)?.name ?? '';
}

function legendaryRows(data: GuideData): string[][] {
  return [...data.content.families.values()].flatMap((family: FamilyDef): string[][] =>
    familyPieces(data.content, family.id).map((base: ItemBaseDef): string[] => [esc(familyName(data, family.id)), `<b>${esc(base.name)}</b>`, base.slot === null ? '' : SLOT_NAMES[base.slot], esc(base.power?.text ?? ''), esc(whereLikely(placesFor(data.content, base)))]),
  );
}

function favouredWeapons(data: GuideData, lean: DropLean): string {
  const groups: string[] = leanWeapons(data.content, lean).map((group: WeaponGroup): string => group.needs);
  const slots: string[] = lean.slots.map((slot: ItemSlot): string => `${SLOT_NAMES[slot]} 장비`);
  return esc(list([...groups, ...slots]));
}

function favouredFamilies(data: GuideData, lean: DropLean): string {
  return esc(list(lean.families.map((id: string): string => familyName(data, id))));
}

function levelsOf(data: GuideData, lean: DropLean): string {
  const levels: number[] = leanZones(data.content, lean).map((zone: ZoneDef): number => zone.level);
  const low: number = Math.min(...levels);
  const high: number = Math.max(...levels);
  return low === high ? String(low) : `${low}~${high}`;
}

function leanRows(data: GuideData): string[][] {
  return data.content.leans.map((lean: DropLean): string[] => [
    esc(`${lean.name.charAt(0).toUpperCase()}${lean.name.slice(1)}`),
    levelsOf(data, lean),
    lean.share > 1 ? favouredWeapons(data, lean) : '',
    lean.share > 1 ? favouredFamilies(data, lean) : '',
    lean.legendary > 1 ? `전설 아이템 ×${decimal(lean.legendary, 0)}` : '',
  ]);
}

function bossLine(data: GuideData): string {
  const court: DropLean | undefined = data.content.leans.find((lean: DropLean): boolean => lean.legendary > 1);
  if (court === undefined) return '';
  const floorId: string | undefined = [...data.content.monsters.values()].find((monster: MonsterDef): boolean => monster.boss !== null)?.boss?.drop.floor;
  const floor: RarityDef | undefined = data.content.rarities.find((rarity: RarityDef): boolean => rarity.id === floorId);
  const floorName: string = floor?.name.toLowerCase() ?? '희귀';
  return `${esc(court.name)}에서는 전설 아이템의 드롭 가중치가 다른 지역의 ${decimal(court.legendary, 0)}배입니다. 보스는 항상 ${esc(floorName)} 등급 이상의 아이템을 떨어뜨립니다. 이곳의 전설 아이템 비율은 ${percent(legendaryShare(data.content, court, floor?.id ?? null))}, 다른 지역은 ${percent(legendaryShare(data.content, null, floor?.id ?? null))}입니다.`;
}

function shareWord(data: GuideData): string {
  const shares: number[] = [...new Set(data.content.leans.filter((lean: DropLean): boolean => lean.share > 1).map((lean: DropLean): number => lean.share))];
  return shares.length === 1 ? `${decimal(shares[0] ?? 1, 1)}배` : '몇 배';
}

function affixRows(data: GuideData): string[][] {
  return [...data.content.affixes.values()].map((affix: AffixDef): string[] => [
    esc(affix.label),
    esc(affix.op === 'percent' ? `${statLabel(affix.stat)} 증가` : statLabel(affix.stat)),
    `+${statAmount(affix.stat, affix.op, affix.min)}~${statAmount(affix.stat, affix.op, affix.max)}`,
    esc(list(affix.slots.map((slot: ItemSlot): string => SLOT_NAMES[slot]))),
  ]);
}

function statsInPlay(data: GuideData): StatId[] {
  const seen: Set<StatId> = new Set<StatId>();
  for (const affix of data.content.affixes.values()) seen.add(affix.stat);
  for (const base of data.content.itemBases.values()) for (const mod of base.implicit) seen.add(mod.stat);
  return [...seen];
}

function weaponRows(data: GuideData): string[][] {
  return [...data.content.itemBases.values()]
    .filter((base: ItemBaseDef): boolean => base.slot === 'weapon' && base.dropWeight > 0 && base.power === null)
    .toSorted((a: ItemBaseDef, b: ItemBaseDef): number => a.minLevel - b.minLevel)
    .map((base: ItemBaseDef): string[] => {
      const low: number = base.implicit.find((mod): boolean => mod.stat === 'damageMin')?.value ?? 0;
      const high: number = base.implicit.find((mod): boolean => mod.stat === 'damageMax')?.value ?? 0;
      const speed: number = base.implicit.find((mod): boolean => mod.stat === 'attackSpeed')?.value ?? 0;
      const changes: string = base.variants.map((variant): string => data.content.skills.get(variant.becomes)?.name ?? '').filter((name: string): boolean => name.length > 0).join(', ');
      return [esc(base.name), String(base.minLevel), `${low}~${high}`, speed === 0 ? '' : `${speed > 0 ? '+' : '−'}${percent(Math.abs(speed))}`, changes.length === 0 ? '' : `기본 베기 스킬이 ${esc(changes)}(으)로 변경`];
    });
}

function powered(data: GuideData): RarityDef | undefined {
  return data.content.rarities.find((rarity: RarityDef): boolean => rarity.powers);
}

export function itemsPage(data: GuideData): PageBody {
  const legendary: RarityDef | undefined = powered(data);
  const families: readonly FamilyDef[] = [...data.content.families.values()];
  const growth: string = percent(data.content.itemScaling.implicitPerLevel);
  const ratioCap: string = decimal(data.content.itemScaling.implicitRatioMax, 1);
  const quarrel: SkillDef | undefined = data.content.skills.get('quarrel');
  return {
    kicker: '가이드',
    title: '아이템',
    lede: '착용할 수 있는 장비, 희귀도와 아이템 옵션의 효과를 알아봅니다.',
    description: 'The Lost Storm 아이템 가이드: 장비 슬롯, 희귀도와 드롭 확률, 옵션과 무기, 계열별 전설 아이템, 주요 획득 지역 및 능력치 효과.',
    body: [
      section(
        'slots',
        '장비 착용',
        para(
          `장비 슬롯은 총 ${ITEM_SLOTS.length}개입니다: ${esc(list(ITEM_SLOTS.map((slot: ItemSlot): string => SLOT_NAMES[slot])))}. 무기는 모든 스킬의 기본 피해량 범위를 결정하므로 가장 중요한 장비입니다. 나머지 장비는 생명력, 방어력, 속도 등의 능력치를 높입니다.`,
          `모든 아이템에는 획득 당시 캐릭터 레벨과 비슷한 아이템 레벨이 있습니다. 고정 수치 기본 옵션(피해량, 방어력, 생명력, 마나, 재생)은 1레벨을 초과할 때마다 ${growth}씩 증가합니다. 비율형 기본 옵션은 더 완만하게 증가하며 1레벨 수치의 최대 ${ratioCap}배까지 높아집니다. 무작위 옵션도 레벨에 따라 증가합니다. 무거운 무기의 공격 속도 감소나 판금 장비의 이동 속도 감소 같은 불이익은 레벨과 관계없이 동일합니다. 15레벨 검은 2레벨 검보다 훨씬 강력합니다.`,
        ),
      ),
      section(
        'weapons',
        '무기',
        [
          para(`무거운 무기는 공격 속도가 느리지만 피해량이 높습니다. ${quarrel === undefined ? '' : `석궁을 장착하면 기본 베기 스킬이 원거리 공격인 ${esc(quarrel.name)}(으)로 변경됩니다.`} 아래 피해량은 1레벨 아이템 기준이며 아이템 레벨에 따라 증가합니다.`),
          table({ head: ['무기', '최소 레벨', '피해량', '공격 속도', '스킬 변경'], rows: weaponRows(data), className: 'wide' }),
        ].join('\n'),
      ),
      section(
        'rarity',
        '희귀도',
        [
          para('대부분의 드롭 아이템은 일반 등급입니다. 마법 및 희귀 아이템에는 기본 옵션 외에 무작위 옵션이 추가됩니다. 마법 및 희귀 몬스터 무리는 더 많은 아이템을 떨어뜨리고, 희귀 우두머리는 항상 마법 등급 이상의 아이템을 떨어뜨립니다.'),
          table({ head: ['희귀도', '드롭 비율', '무작위 옵션 수'], rows: rarityRows(data) }),
        ].join('\n'),
      ),
      section(
        'legendary',
        '전설 아이템',
        [
          para(
            `${esc(legendary?.name.toLowerCase() ?? '전설')} 등급 아이템은 고유한 이름과 특별한 능력을 지닙니다. 동시에 최대 ${legendary?.wornLimit ?? 0}개까지 착용할 수 있습니다. 서로 시너지를 내는 ${families.length}개 계열(${esc(list(families.map((family: FamilyDef): string => family.name)))})로 구성됩니다.`,
          ),
          table({ head: ['계열', '아이템', '슬롯', '특수 능력', '주요 획득 지역'], rows: legendaryRows(data), className: 'wide' }),
          para(`각 ${link('/guide/builds/', '빌드 페이지')}에서 적합한 전설 아이템과 변경 효과, 우선 획득 순서를 확인할 수 있습니다.`),
        ].join('\n'),
      ),
      section(
        'where',
        '아이템 획득 지역',
        [
          para(
            `모든 지역에서 모든 종류의 아이템이 드롭됩니다. 일부 지역은 특정 종류의 아이템에 유리합니다. 해당 지역에서 선호 무기의 상대적 드롭 가중치는 다른 지역의 약 ${shareWord(data)}이며 선호 계열의 전설 아이템에도 같은 효과가 적용됩니다. 표에 별도로 명시되지 않는 한 전체 드롭 수량이나 희귀도는 증가하지 않습니다.`,
            bossLine(data),
          ),
          table({ head: ['지역', '몬스터 레벨', '선호 장비', '선호 전설 계열', '희귀도 보너스'], rows: leanRows(data), className: 'wide' }),
        ].join('\n'),
      ),
      section(
        'affixes',
        '무작위 옵션',
        [
          para('마법, 희귀, 전설 아이템에 부여될 수 있는 무작위 옵션입니다. 수치 범위는 1레벨 아이템 기준이며 높은 레벨에서는 더 높은 수치가 적용됩니다. 동일한 능력치 옵션이 한 아이템에 두 번 부여되지는 않습니다.'),
          table({ head: ['옵션', '효과', '1레벨 수치 범위', '적용 장비'], rows: affixRows(data), className: 'wide' }),
        ].join('\n'),
      ),
      section(
        'stats',
        '능력치별 효과',
        [
          table({ head: ['능력치', '효과', '상한'], rows: statsInPlay(data).map((stat: StatId): string[] => [esc(statLabel(stat)), esc(STAT_MEANINGS[stat]), esc(capNote(data, stat))]) }),
          para(`피해량, 방어력 및 저항의 상호 작용은 ${link('/guide/combat/', '전투')} 페이지에서 확인할 수 있습니다.`),
        ].join('\n'),
      ),
    ].join('\n'),
  };
}
