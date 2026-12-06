import type { BossDef, BossPhase, MonsterDef, RarityDef, SkillDef } from '../../../sim/content/types.ts';
import type { MonsterModDef } from '../../../sim/content/combat-types.ts';
import type { PackRankDef, RankModChoice, RankScale } from '../../../sim/content/rank-types.ts';
import { gapBand, gapScale } from '../../../sim/progression.ts';
import { ARMOUR_HALF_POINT, armourReduction } from '../../../sim/stats.ts';
import type { GuideData } from '../data.ts';
import { monster, skill, zone } from '../data.ts';
import { capPercent } from '../facts.ts';
import { bullets, decimal, esc, link, list, note, para, percent, section, subsection, table, terms } from '../html.ts';
import type { PageBody } from '../layout.ts';
import { gateLevel } from './start.ts';

export const COMBAT_PAGE = {
  armourSamples: [10, 25, 50, 100, 200, 300],
  gapHero: 10,
  gapSteps: [0, 4, 5, 6, 7, 8, 10],
  boss: 'timekeeper_gatekeeper',
} as const;

function times(scale: number): string {
  return `×${decimal(scale, 2)}`;
}

function more(scale: number): string {
  return scale >= 1 ? `${percent(scale - 1)} 증가` : `${percent(1 - scale)} 감소`;
}

function rank(data: GuideData, id: string): PackRankDef {
  const found: PackRankDef | undefined = data.content.packRanks.ranks.find((entry: PackRankDef): boolean => entry.id === id);
  if (found === undefined) throw new Error(`no pack rank ${id}`);
  return found;
}

function scaleLine(scale: RankScale): string {
  return `생명력 ${more(scale.life)}, 피해량 ${more(scale.damage)}, 경험치 ${times(scale.xp)}`;
}

function modEffect(data: GuideData, mod: MonsterModDef): string {
  const parts: string[] = [];
  if (mod.speedScale !== 1) parts.push(`이동 속도 ${percent(Math.abs(mod.speedScale - 1))} ${mod.speedScale > 1 ? '증가' : '감소'}`);
  if (mod.lifeScale !== 1) parts.push(`생명력 ${more(mod.lifeScale)}`);
  if (mod.damageScale !== 1) parts.push(`공격 피해량 ${percent(Math.abs(mod.damageScale - 1))} ${mod.damageScale > 1 ? '증가' : '감소'}`);
  if (mod.sizeScale > 1) parts.push('몸집 증가');
  if (mod.staggerScale < 1) parts.push(`경직 ${percent(1 - mod.staggerScale)} 감소`);
  if (mod.regen > 0) parts.push(`일정 시간 피격되지 않으면 초당 생명력의 ${percent(mod.regen)} 회복`);
  if (mod.deathSkill !== null) parts.push(`사망 직후 해당 위치에서 폭발(${esc(skill(data, mod.deathSkill).name)})하므로 멀리 피하세요`);
  return parts.join(', ');
}

function poolMods(data: GuideData): MonsterModDef[] {
  return data.content.packRanks.pool.map((choice: RankModChoice): MonsterModDef => {
    const found: MonsterModDef | undefined = data.content.monsterMods.get(choice.mod);
    if (found === undefined) throw new Error(`no monster mod ${choice.mod}`);
    return found;
  });
}

function rarityName(data: GuideData, id: string): string {
  const found: RarityDef | undefined = data.content.rarities.find((rarity: RarityDef): boolean => rarity.id === id);
  if (found === undefined) throw new Error(`the guide names the unknown rarity ${id}`);
  return found.name.toLowerCase();
}

function bossOf(data: GuideData): { readonly monster: MonsterDef; readonly boss: BossDef } {
  const found: MonsterDef = monster(data, COMBAT_PAGE.boss);
  if (found.boss === null) throw new Error(`${found.id} is not a boss`);
  return { monster: found, boss: found.boss };
}

function phaseSkills(data: GuideData, phase: BossPhase): SkillDef[] {
  return phase.skills.map((entry): SkillDef => skill(data, entry.skill));
}

function phaseText(data: GuideData, phase: BossPhase, index: number, all: readonly BossPhase[]): string {
  const skills: readonly SkillDef[] = phaseSkills(data, phase);
  const before: ReadonlySet<string> = new Set<string>(index === 0 ? [] : phaseSkills(data, all[index - 1] ?? phase).map((entry: SkillDef): string => entry.id));
  const now: ReadonlySet<string> = new Set<string>(skills.map((entry: SkillDef): string => entry.id));
  const added: SkillDef[] = skills.filter((entry: SkillDef): boolean => !before.has(entry.id));
  const dropped: SkillDef[] = index === 0 ? [] : phaseSkills(data, all[index - 1] ?? phase).filter((entry: SkillDef): boolean => !now.has(entry.id));
  const when: string = index === 0 ? '전투 시작부터' : `생명력 ${percent(phase.below)} 미만`;
  const what: string = added.map((entry: SkillDef): string => `<b>${esc(entry.name)}</b>: ${esc(entry.description)}`).join(' ');
  const gone: string = dropped.length === 0 ? '' : ` ${esc(list(dropped.map((entry: SkillDef): string => entry.name)))} 사용을 중단합니다.`;
  return `${when}: ${index === 0 ? '사용 스킬' : '추가 스킬'} — ${what}${gone}`;
}

function typedSkills(data: GuideData, type: 'storm' | 'frost'): string[] {
  const { boss } = bossOf(data);
  const fromBoss: SkillDef[] = boss.phases.flatMap((phase: BossPhase): SkillDef[] => phaseSkills(data, phase));
  const fromMods: SkillDef[] = poolMods(data).flatMap((mod: MonsterModDef): SkillDef[] => (mod.deathSkill === null ? [] : [skill(data, mod.deathSkill)]));
  const names: string[] = [...fromBoss, ...fromMods].filter((entry: SkillDef): boolean => entry.damage.type === type).map((entry: SkillDef): string => entry.name);
  return [...new Set(names)];
}

export function gapRows(data: GuideData): string[][] {
  const gap = data.content.player.xp.gap;
  const hero: number = COMBAT_PAGE.gapHero;
  return COMBAT_PAGE.gapSteps.map((step: number): string[] => [step === 0 ? '캐릭터와 동일한 레벨' : `${step}레벨 차이`, percent(gapScale(gap, hero, hero - step))]);
}

export function combatPage(data: GuideData): PageBody {
  const base = data.content.player.baseStats;
  const per = data.content.player.perLevel;
  const rules = data.content.player.resistance;
  const gap = data.content.player.xp.gap;
  const magic: PackRankDef = rank(data, 'magic');
  const rare: PackRankDef = rank(data, 'rare');
  const { monster: boss, boss: bossDef } = bossOf(data);
  const manaPerLevel: number = per.find((mod): boolean => mod.stat === 'maxMana')?.value ?? 0;
  const lifePerLevel: number = per.find((mod): boolean => mod.stat === 'maxLife')?.value ?? 0;
  return {
    kicker: '가이드',
    title: '전투 시스템',
    lede: '공격 피해량과 받는 피해를 결정하는 요소, 그리고 전투에서 주의할 점을 알아봅니다.',
    description: 'The Lost Storm 전투 가이드: 피해량, 치명타, 방어력, 저항, 마나, 경직, 경험치, 마법 및 희귀 몬스터 무리와 첫 보스.',
    body: [
      section(
        'damage',
        '피해량',
        [
          para(
            '모든 스킬의 피해량은 무기를 기반으로 계산됩니다. 공격 시 무기의 피해량 범위에서 수치를 결정하고 피해량 보너스와 스킬의 피해 배율을 적용합니다. 일부 스킬은 자체 추가 피해량도 적용하며, 치명타가 발생할 수도 있습니다.',
            '따라서 좋은 무기는 주문을 포함한 모든 스킬을 강화합니다. 스킬 트리와 장비의 피해량 보너스는 전체 스킬에 적용되지만, 무기 스킬 피해량이나 번개 스킬 피해량 보너스는 해당 유형에만 적용됩니다.',
            `기본 피해량은 ${decimal(base.damageMin, 0)}~${decimal(base.damageMax, 0)}이며 레벨마다 조금씩 증가합니다. 무기는 이보다 훨씬 많은 피해량을 추가합니다.`,
          ),
          subsection(
            '치명타',
            para(`치명타가 발생하면 피해량에 배율을 적용합니다. 기본 치명타 확률은 ${percent(base.critChance)}, 피해 배율은 ${times(base.critMultiplier)}입니다. 치명타 확률 상한은 ${capPercent(data, 'critChance')}이며 피해 배율에는 상한이 없습니다.`),
          ),
        ].join('\n'),
      ),
      section(
        'defence',
        '방어력과 저항',
        [
          para(`방어력은 받는 피해를 일정 비율 감소시킵니다. 낮은 방어력 구간에서 증가 효과가 가장 크며, 방어력 ${ARMOUR_HALF_POINT}에서는 ${percent(armourReduction(ARMOUR_HALF_POINT, rules.armourCap))}만큼 감소합니다. 최대 피해 감소율은 ${percent(rules.armourCap)}입니다.`),
          table({ head: ['방어력', '피해 감소율'], rows: COMBAT_PAGE.armourSamples.map((value: number): string[] => [String(value), percent(armourReduction(value, rules.armourCap))]) }),
          para(
            `폭풍 및 냉기 저항은 방어력 적용 후 해당 속성 피해를 추가로 줄입니다. 최대 저항은 ${percent(rules.cap)}입니다. 폭풍 속성 공격은 ${esc(list(typedSkills(data, 'storm')))}, 냉기 속성 공격은 ${esc(list(typedSkills(data, 'frost')))}입니다. 나머지는 방어력으로만 감소하는 물리 피해입니다.`,
          ),
          para(`생명력도 생존에 중요합니다. 기본 생명력은 ${decimal(base.maxLife, 0)}이며 레벨마다 ${decimal(lifePerLevel, 0)}씩 증가합니다.`),
        ].join('\n'),
      ),
      section(
        'mana',
        '마나',
        para(
          `스킬은 마나를 소모하지만 ${esc(skill(data, 'cleave').name)}와 ${esc(skill(data, 'dodge_roll').name)}는 소모하지 않습니다. 기본 마나는 ${decimal(base.maxMana, 0)}이며 레벨마다 ${decimal(manaPerLevel, 0)} 증가하고 초당 ${decimal(base.manaRegen, 1)} 회복합니다. 2번 키의 마나 물약으로 더 빠르게 회복할 수 있습니다. 주문 중심 빌드는 재사용 대기시간보다 마나 부족이 먼저 문제가 되므로 장비와 스킬 트리의 마나 옵션이 중요합니다.`,
        ),
      ),
      section(
        'stagger',
        '경직과 밀쳐내기',
        [
          para(
            '공격이 적중하면 적을 조금 밀쳐내고 잠시 경직시킵니다. 공격을 준비하던 적이 경직되면 해당 공격이 취소됩니다. 강력한 스킬일수록 더 멀리 밀쳐내고 경직 시간이 길어집니다. 충전 공격이나 강타는 빠른 베기로 막을 수 없는 강력한 공격도 저지할 수 있습니다.',
            '일부 강력한 공격은 준비 단계가 일정 수준을 넘으면 약한 공격으로 저지할 수 없습니다. 이때는 강력한 공격만 저지할 수 있습니다. 불굴 특성의 적은 경직이 적으며 보스는 경직되지 않고 피격 시에도 거의 밀려나지 않습니다.',
          ),
          note(`공격 준비 동작을 주시하세요. 강력한 공격일수록 준비 시간이 길기 때문에 적중하기 전에 구르기로 피하거나 강력한 공격으로 저지하는 것이 좋습니다.`),
        ].join('\n'),
      ),
      section(
        'xp',
        '경험치와 레벨 차이',
        [
          para(
            `${esc(zone(data, 'hall_of_time').name)}과 ${esc(zone(data, 'keepers_gate').name)}의 적은 캐릭터 레벨에 맞춰 등장합니다. 캐릭터보다 레벨이 너무 높거나 낮은 적은 경험치를 적게 줍니다. ${gapBand(gap, COMBAT_PAGE.gapHero)}레벨 차이까지는 감소가 없고(성장하면 허용 범위가 조금 늘어납니다), 그 이상부터는 빠르게 감소합니다.`,
          ),
          table({ head: ['적 레벨', '획득 경험치'], rows: gapRows(data), caption: `캐릭터 ${COMBAT_PAGE.gapHero}레벨 기준` }),
          para(`사망하면 다음 레벨에 필요한 경험치의 ${percent(data.content.player.deathPenalty.xpPercent)}를 잃습니다. 레벨 자체는 내려가지 않습니다.`),
        ].join('\n'),
      ),
      section(
        'packs',
        '마법 및 희귀 몬스터 무리',
        [
          para(`대부분은 일반 몬스터 무리입니다. 일부는 빛을 내며 마법 등급은 파란색, 희귀 등급은 금색으로 표시됩니다. 레벨이 높아질수록 더 자주 등장합니다.`),
          terms([
            [
              `<span style="color: ${esc(magic.color)}">${esc(magic.name)}</span>`,
              `초기 등장 확률은 약 ${percent(magic.chance?.base ?? 0)}, 최대 ${percent(magic.chance?.max ?? 0)}입니다. 모든 구성원에게 ${scaleLine(magic.members)} 및 아래 특성 중 하나가 적용됩니다. 더 많은 아이템을 떨어뜨립니다.`,
            ],
            [
              `<span style="color: ${esc(rare.color)}">${esc(rare.name)}</span>`,
              `초기 등장 확률은 약 ${percent(rare.chance?.base ?? 0)}, 최대 ${percent(rare.chance?.max ?? 0)}입니다. 구성원에게 ${scaleLine(rare.members)}이 적용됩니다. 우두머리는 두 단어로 된 이름과 ${scaleLine(rare.leader ?? rare.members)}, 특성 ${rare.leader?.mods ?? 0}개를 지니며, 마법 등급 이상의 추가 아이템을 항상 ${rare.leader?.items ?? 0}개 떨어뜨립니다.`,
            ],
          ]),
          subsection('특성', bullets(poolMods(data).map((mod: MonsterModDef): string => `<b>${esc(mod.prefix)}</b>: ${modEffect(data, mod)}.`))),
        ].join('\n'),
      ),
      section(
        'boss',
        `보스: ${boss.name}`,
        [
          para(
            `${esc(boss.name)}은 ${gateLevel(data)}레벨에 열리는 관문 너머 ${esc(zone(data, 'keepers_gate').name)}에서 기다립니다. 이동이 느리지만 플레이어를 추적하며 생명력이 줄어들면 전투 방식이 두 번 바뀝니다. 직접 공략법을 알아내고 싶다면 여기까지만 읽으세요.`,
          ),
          bullets(bossDef.phases.map((phase: BossPhase, index: number): string => phaseText(data, phase, index, bossDef.phases))),
          para(
            `처치할 때마다 ${esc(rarityName(data, bossDef.drop.floor))} 등급 이상의 아이템 ${bossDef.drop.items}개와 골드를 떨어뜨립니다. 최초 처치 시에는 한 레벨에 필요한 경험치의 ${percent(bossDef.firstKill?.xpShare ?? 0)}도 얻습니다.`,
            `공략 요령: 휩쓸기 공격 범위에서 계속 벗어나고, 이동 속도를 늦추는 지면에 머물지 않으며, 이동을 제한하는 선은 구르기로 통과하세요. 각 ${link('/guide/builds/', '빌드 페이지')}에서 해당 빌드의 보스전 승률을 확인할 수 있습니다.`,
          ),
        ].join('\n'),
      ),
    ].join('\n'),
  };
}
