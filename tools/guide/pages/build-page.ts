import { emptyEquipment } from '../../../sim/items.ts';
import { computeStats } from '../../../sim/stats.ts';
import { ANY_WEAPON } from '../../../sim/weapons.ts';
import type { DropLean, ItemBaseDef, RarityDef, SkillTreeNodeDef, StatBlock } from '../../../sim/content/types.ts';
import type { SkillPolicy } from '../../simulate-policies.ts';
import { namedSkill } from '../builds.ts';
import type { GuideData } from '../data.ts';
import { buildMeasure, focusSkill, levelForPlace, measuredNow, path, place, route, topLevel } from '../data.ts';
import { SLOT_NAMES } from '../facts.ts';
import { bullets, decimal, esc, list, minutes, note, para, percent, section, signedPercent, table } from '../html.ts';
import type { LegendaryPlaces } from '../legendaries.ts';
import { legendary, legendaryShare, placesFor } from '../legendaries.ts';
import { signatureSection } from '../signature.ts';
import { treePicture } from '../tree-picture.ts';
import type { NamedMeasure } from './measured-view.ts';
import { barChart, bossAt, levelMinutes, measuredTable } from './measured-view.ts';

export interface BuildName {
  readonly name: string;
  readonly kind: string;
}

export const BUILD_NAMES: Readonly<Record<string, BuildName>> = {
  stormcaller: { name: '폭풍술사', kind: '지팡이와 번개' },
  bulwark: { name: '불씨 수호자', kind: '중무기와 화염' },
  whirlwind: { name: '대소용돌이', kind: '검과 물' },
  windrunner: { name: '밤의 사수', kind: '석궁과 그림자' },
  'echo-weaver': { name: '메아리', kind: '모든 무기, 두 번 공격' },
};

export function buildName(id: string): BuildName {
  const found: BuildName | undefined = BUILD_NAMES[id];
  if (found === undefined) throw new Error(`the build ${id} has no name in the guide`);
  return found;
}

export interface LegendaryNote {
  readonly item: string;
  readonly changes: string;
}

export interface BuildNotes {
  readonly id: string;
  readonly name: string;
  readonly kind: string;
  readonly forWho: string;
  readonly plays: readonly string[];
  readonly lean: readonly string[];
  readonly lookFor: readonly string[];
  readonly avoid: readonly string[];
  readonly legendaries: readonly LegendaryNote[];
  readonly chase: string;
  readonly strengths: readonly string[];
  readonly weakSpots: readonly string[];
  readonly thin: readonly string[];
  readonly mainSkill: string | null;
  readonly marks: Readonly<Record<string, string>>;
  readonly afterRoute: string;
}

export const BUILD_PAGE = {
  bossLevelIndex: 0,
  levelIndex: 1,
} as const;

export function buildHref(id: string): string {
  return `/guide/builds/${id}/`;
}

function kindLabel(node: SkillTreeNodeDef): string {
  switch (node.kind) {
    case 'minor':
      return '';
    case 'notable':
      return '<span class="tag notable">주요 노드</span>';
    case 'keystone':
      return '<span class="tag keystone">핵심 특성</span>';
  }
  return '';
}

function pathsOf(data: GuideData, order: readonly string[]): string[] {
  const counts: Map<string, number> = new Map<string, number>();
  for (const id of order) {
    const node: SkillTreeNodeDef = place(data, id);
    counts.set(node.path, (counts.get(node.path) ?? 0) + 1);
  }
  return [...counts].toSorted((a: [string, number], b: [string, number]): number => b[1] - a[1]).map(([id, count]: [string, number]): string => `${path(data, id).name} (${count})`);
}

function routeList(data: GuideData, order: readonly string[], notes: BuildNotes): string {
  let shownLevel: number = 0;
  const items: string[] = order.map((id: string, index: number): string => {
    const node: SkillTreeNodeDef = place(data, id);
    const level: number = levelForPlace(data.content, index + 1);
    const levelMark: string = level === shownLevel ? '' : `<span class="at-level">${level}레벨</span>`;
    shownLevel = level;
    const mark: string | undefined = notes.marks[id];
    return `<li class="${node.kind}" style="--tint:${esc(path(data, node.path).tint)}">${levelMark}<span class="step">${index + 1}</span><span class="what"><b>${esc(node.name)}</b> ${kindLabel(node)}<span class="does">${esc(node.description)}</span>${mark === undefined ? '' : `<span class="why">${mark}</span>`}</span></li>`;
  });
  return `<ol class="route">\n${items.join('\n')}\n</ol>`;
}

function treeStats(data: GuideData, order: readonly string[], level: number): StatBlock {
  return computeStats(data.content, level, emptyEquipment(), order, [], ANY_WEAPON);
}

function glance(data: GuideData, notes: BuildNotes, order: readonly string[]): string {
  const level: number = topLevel(data.spec);
  const bare: StatBlock = treeStats(data, [], level);
  const built: StatBlock = treeStats(data, order, level);
  const keystones: string[] = order.map((id: string): SkillTreeNodeDef => place(data, id)).filter((node: SkillTreeNodeDef): boolean => node.kind === 'keystone').map((node: SkillTreeNodeDef): string => esc(node.name));
  const rows: readonly (readonly [string, string])[] = [
    ['성장 경로', esc(list(pathsOf(data, order)))],
    ['주력 스킬', esc(mainSkillName(data, notes))],
    ['핵심 특성', keystones.length === 0 ? '없음' : list(keystones)],
    [`${level}레벨 생명력`, `${Math.round(built.maxLife)} <span class="vs">(${Math.round(bare.maxLife)} 노드 미활성화 기준)</span>`],
    ['스킬 트리 방어력', `${Math.round(built.armour)}`],
    ['치명타', `확률 ${percent(built.critChance)}, 피해 배율 ×${decimal(built.critMultiplier, 2)}`],
    ['스킬 트리 피해량', signedPercent(built.damagePercent)],
    ['공격 속도', `×${decimal(built.attackSpeed, 2)}`],
  ];
  return `<dl class="glance">${rows.map(([term, value]: readonly [string, string]): string => `<div><dt>${term}</dt><dd>${value}</dd></div>`).join('')}</dl>
<p class="small">생명력, 방어력 등은 장비를 착용하지 않은 ${level}레벨 캐릭터에 해당 성장 경로를 적용한 수치입니다. 장비를 착용하면 추가 효과를 얻습니다.</p>`;
}

function capitalised(text: string): string {
  return text.length === 0 ? text : `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function withArticle(name: string): string {
  return name;
}

export function whereLikely(places: LegendaryPlaces): string {
  const leaning: DropLean[] = [...places.family, ...places.weapon];
  const boss: string[] = places.boss.filter((lean: DropLean): boolean => !leaning.includes(lean)).map((lean: DropLean): string => lean.name);
  if (leaning.length === 0) return capitalised(boss.length === 0 ? '모든 지역 동일' : `모든 지역에서 획득 가능, ${list(boss)}에서 더 자주 등장`);
  return capitalised(list([...leaning.map((lean: DropLean): string => lean.name), ...boss]));
}

function legendaryRow(data: GuideData, entry: LegendaryNote): string[] {
  const base: ItemBaseDef = legendary(data.content, entry.item);
  return [`<b>${esc(base.name)}</b>`, base.slot === null ? '' : esc(capitalised(SLOT_NAMES[base.slot])), esc(base.power?.text ?? ''), esc(entry.changes), esc(whereLikely(placesFor(data.content, base)))];
}

function legendariesSection(data: GuideData, notes: BuildNotes): string {
  const rarity: RarityDef | undefined = data.content.rarities.find((entry: RarityDef): boolean => entry.powers);
  const share: number = legendaryShare(data.content, null, null);
  const first: LegendaryNote | undefined = notes.legendaries[0];
  const firstName: string = first === undefined ? '' : esc(legendary(data.content, first.item).name);
  return section(
    'legendaries',
    '전설 아이템',
    [
      para(
        `약 ${Math.round(1 / share)}개의 드롭 아이템 중 하나가 전설 등급이며 동시에 ${rarity?.wornLimit ?? 0}개까지 착용할 수 있습니다. 아래는 이 빌드에 적합한 전설 아이템입니다. 각각 착용해도 좋지만 함께 착용하면 플레이 방식이 달라집니다.`,
        '모든 지역에서 모든 전설 아이템을 획득할 수 있습니다. 마지막 열은 해당 종류가 더 자주 등장하는 지역을 표시합니다.',
      ),
      table({ head: ['아이템', '슬롯', '특수 능력', '변경 효과', '주요 획득 지역'], rows: notes.legendaries.map((entry: LegendaryNote): string[] => legendaryRow(data, entry)), className: 'wide' }),
      first === undefined ? '' : para(`우선 획득 목표: ${withArticle(firstName)}. ${notes.chase}`),
    ].join('\n'),
  );
}

export function namedMeasures(data: GuideData): NamedMeasure[] {
  return data.spec.builds.map((build): NamedMeasure => ({ id: build.id, name: buildName(build.id).name, href: buildHref(build.id), measure: buildMeasure(data, build.id) }));
}

export function comparison(data: GuideData, current: string): string {
  const entries: NamedMeasure[] = namedMeasures(data);
  const level: number = data.spec.levels[BUILD_PAGE.levelIndex] ?? topLevel(data.spec);
  const bossLevel: number = data.spec.levels[BUILD_PAGE.bossLevelIndex] ?? topLevel(data.spec);
  return [
    `<div class="charts">`,
    barChart(entries, { title: `${level}레벨 도달 시간`, hint: '짧을수록 빠름', value: (measure): number | null => levelMinutes(measure.steady, level), show: (value: number): string => `${Math.round(value)}분`, lowerIsBetter: true }, current),
    barChart(entries, { title: `${bossLevel}레벨 보스전`, hint: '승리까지 걸린 시간(초), 짧을수록 좋음', value: (measure): number | null => bossAt(measure.steady, bossLevel)?.seconds ?? null, show: (value: number): string => `${Math.round(value)}초`, lowerIsBetter: true }, current),
    barChart(entries, { title: `${bossLevel}레벨 보스전(부주의한 플레이)`, hint: '보스전 승률', value: (measure): number | null => bossAt(measure.careless, bossLevel)?.winShare ?? null, show: (value: number): string => percent(value), lowerIsBetter: false }, current),
    barChart(entries, { title: '시간당 사망 횟수(부주의한 플레이)', hint: '적을수록 안전함', value: (measure): number | null => measure.careless.deathsPerHour, show: (value: number): string => decimal(value, 1), lowerIsBetter: true }, current),
    `</div>`,
  ].join('\n');
}

function drinks(policy: SkillPolicy): string {
  return policy.flaskAt === null ? '물약을 사용하지 않음' : `생명력 ${percent(policy.flaskAt)}에서 생명력 물약 사용`;
}

function habits(policy: SkillPolicy): string {
  const dodge: string = policy.habits.dodges ? '예고된 공격을 피함' : '공격을 피하지 않음';
  return `${dodge}, ${drinks(policy)}, ${policy.rolls ? '구르기로 위험 회피' : '구르기 미사용'}`;
}

export function measuredMethod(data: GuideData): string {
  return para(
    `이 수치는 실제 게임 규칙에 따라 새 캐릭터로 빌드별 ${data.measured.runs}회 시뮬레이션한 결과입니다. 신중한 플레이: ${habits(namedSkill(data.policies, data.spec.skill))}. 부주의한 플레이: ${habits(namedSkill(data.policies, data.spec.careless))}. 두 방식 모두 안내된 성장 경로를 따르고 피해량과 생존력을 최대한 높이는 장비를 착용합니다.`,
    '시뮬레이션 플레이어는 아이템을 살펴보지 않고 곧바로 다음 전투로 이동하므로 실제 플레이어는 레벨을 올리는 데 더 오래 걸립니다. 실제 플레이 시간보다는 빌드 간 상대적인 성능을 비교하세요.',
    measuredNow(data) ? `현재 게임 밸런스(${data.balance})에서 측정했습니다.` : `측정 당시 밸런스: ${data.measured.fingerprint}. 현재 밸런스: ${data.balance}.`,
  );
}

export function staleNotice(data: GuideData): string {
  return measuredNow(data) ? '' : note(`측정 이후 게임 밸런스가 변경되었습니다. 아래 수치는 이전 버전의 결과이며 변경 사항이 안정되면 다시 측정합니다.`);
}

function deaths(perHour: number): string {
  return perHour === 0 ? '사망 없음' : `시간당 ${decimal(perHour, 1)}회 사망`;
}

export function summaryLine(data: GuideData, id: string): string {
  const measure = buildMeasure(data, id);
  const top: number = topLevel(data.spec);
  const bossLevel: number = data.spec.levels[BUILD_PAGE.bossLevelIndex] ?? top;
  const reached: number | null = levelMinutes(measure.steady, top);
  const climb: string = reached === null ? `일부 시도에서만 ${top}레벨 도달` : `약 ${minutes(reached)} 만에 ${top}레벨 도달`;
  const won: string = percent(bossAt(measure.careless, bossLevel)?.winShare ?? 0);
  return `신중한 플레이: ${climb}, ${deaths(measure.steady.deathsPerHour)}. 부주의한 플레이: ${deaths(measure.careless.deathsPerHour)}, ${bossLevel}레벨 보스전 승률 ${won}.`;
}

export function mainSkillName(data: GuideData, notes: BuildNotes): string {
  return notes.mainSkill ?? focusSkill(data, notes.id).name;
}

export function buildPage(data: GuideData, notes: BuildNotes): string {
  const order: readonly string[] = route(data, notes.id);
  const top: number = topLevel(data.spec);
  return [
    section('glance', '한눈에 보기', glance(data, notes, order)),
    signatureSection(data, notes.id),
    section('plays', '플레이 방식', para(...notes.plays)),
    section(
      'route',
      '성장 경로',
      [
        para(`아래 순서대로 노드를 활성화하세요. 2레벨부터 레벨마다 포인트 2개를 얻으며 첫 포인트 2개는 시간의 전당 초반에 얻습니다. 목록에는 각 노드를 활성화할 수 있는 레벨이 표시됩니다. 시간의 전당 난이도 상승이 멈추는 ${top}레벨까지 안내합니다.`),
        `<figure class="tree">${treePicture(data.content, order, `${notes.name} 스킬 트리 성장 경로`)}<figcaption>채워진 노드는 성장 경로에 포함됩니다. 숫자는 주요 노드와 핵심 특성에 도달하는 순서입니다.</figcaption></figure>`,
        routeList(data, order, notes),
        para(notes.afterRoute),
      ].join('\n'),
    ),
    section('lean', `주력 스킬: ${esc(mainSkillName(data, notes))}`, para(...notes.lean)),
    legendariesSection(data, notes),
    section('gear', '장비', `<div class="two"><div><h3>추천 장비</h3>${bullets(notes.lookFor)}</div><div><h3>피해야 할 장비</h3>${bullets(notes.avoid)}</div></div>`),
    section('strengths', '장점과 단점', `<div class="two"><div><h3>장점</h3>${bullets(notes.strengths)}</div><div><h3>단점</h3>${bullets(notes.weakSpots)}</div></div>`),
    notes.thin.length === 0 ? '' : section('thin', '현재 부족한 요소', para(...notes.thin)),
    section(
      'numbers',
      '성능 측정 결과',
      [
        para(summaryLine(data, notes.id)),
        comparison(data, notes.id),
        measuredTable(namedMeasures(data), data.spec.levels, data.spec.levels[BUILD_PAGE.bossLevelIndex] ?? top),
        measuredMethod(data),
      ].join('\n'),
    ),
  ].join('\n');
}
