import type { ChartGroup, ItemBaseDef, SkillDef, SkillMod, SkillTreeNodeDef, SkillVariant } from '../../../sim/content/types.ts';
import type { SkillUnlock } from '../../../sim/content/shape-types.ts';
import type { GuideData } from '../data.ts';
import { path, playerSkills, skill, unlockPlace } from '../data.ts';
import { decimal, esc, link, list, para, section, table } from '../html.ts';
import type { PageBody } from '../layout.ts';

export interface SkillChange {
  readonly source: string;
  readonly becomes: SkillDef;
}

export function mergedChanges(changes: readonly SkillChange[]): SkillChange[] {
  const merged: Map<string, string[]> = new Map<string, string[]>();
  const skills: Map<string, SkillDef> = new Map<string, SkillDef>();
  for (const change of changes) {
    merged.set(change.becomes.id, [...(merged.get(change.becomes.id) ?? []), change.source]);
    skills.set(change.becomes.id, change.becomes);
  }
  return [...merged.entries()].flatMap(([id, sources]: [string, string[]]): SkillChange[] => {
    const becomes: SkillDef | undefined = skills.get(id);
    return becomes === undefined ? [] : [{ source: list(sources), becomes }];
  });
}

function cost(entry: SkillDef): string {
  return entry.manaCost === 0 ? '없음' : `${decimal(entry.manaCost, 1)} 마나`;
}

function wait(entry: SkillDef): string {
  return entry.cooldown === 0 ? '없음' : `${decimal(entry.cooldown, 2)}초`;
}

export function groupsOf(data: GuideData, skillId: string): ChartGroup[] {
  return data.content.chart.groups.filter((group: ChartGroup): boolean => group.skills.includes(skillId));
}

export function howToGet(data: GuideData, entry: SkillDef): string {
  const place: SkillTreeNodeDef | null = unlockPlace(data, entry.id);
  if (place !== null) return `${esc(path(data, place.path).name)} 경로에서 ${esc(place.name)} 습득`;
  const book: SkillUnlock | undefined = data.content.player.skillBook.find((own: SkillUnlock): boolean => own.skill === entry.id);
  if (book !== undefined) return book.when.length === 0 ? '기본 습득' : '시간의 전당에서 습득';
  const weapon: ItemBaseDef | undefined = variantSources(data, entry.id)[0];
  return weapon === undefined ? '아직 게임에 구현되지 않음' : '석궁 장착';
}

function variantSources(data: GuideData, becomes: string): ItemBaseDef[] {
  return [...data.content.itemBases.values()].filter((base: ItemBaseDef): boolean => base.variants.some((variant: SkillVariant): boolean => variant.becomes === becomes));
}

export function placeChanges(data: GuideData, skillId: string): SkillChange[] {
  return data.content.skillTree.flatMap((node: SkillTreeNodeDef): SkillChange[] =>
    node.variants.filter((variant: SkillVariant): boolean => variant.skill === skillId).map((variant: SkillVariant): SkillChange => ({ source: `${node.name} (${path(data, node.path).name})`, becomes: skill(data, variant.becomes) })),
  );
}

export function itemChanges(data: GuideData, skillId: string): SkillChange[] {
  return [...data.content.itemBases.values()].flatMap((base: ItemBaseDef): SkillChange[] => {
    const own: readonly SkillVariant[] = [...base.variants, ...(base.power?.variants ?? [])];
    return own.filter((variant: SkillVariant): boolean => variant.skill === skillId).map((variant: SkillVariant): SkillChange => ({ source: base.power === null ? base.name : `${base.name} (전설 등급)`, becomes: skill(data, variant.becomes) }));
  });
}

function strengthenedBy(data: GuideData, skillId: string): SkillTreeNodeDef[] {
  return data.content.skillTree.filter((node: SkillTreeNodeDef): boolean => node.skillMods.some((mod: SkillMod): boolean => mod.target.type === 'skill' && mod.target.skill === skillId));
}

function changeLine(change: SkillChange): string {
  const costs: string = change.becomes.manaCost === 0 && change.becomes.cooldown === 0 ? '' : ` <span class="small">(${[change.becomes.manaCost === 0 ? '' : `${decimal(change.becomes.manaCost, 1)} 마나`, change.becomes.cooldown === 0 ? '' : `${decimal(change.becomes.cooldown, 2)}초 재사용 대기시간`].filter((part: string): boolean => part.length > 0).join(', ')})</span>`;
  return `<li><b>${esc(change.becomes.name)}</b> — 변경 조건: ${esc(change.source)}: ${esc(change.becomes.description)}${costs}</li>`;
}

function skillCard(data: GuideData, entry: SkillDef): string {
  const groups: string[] = groupsOf(data, entry.id).map((group: ChartGroup): string => group.name);
  const changes: SkillChange[] = mergedChanges([...placeChanges(data, entry.id), ...itemChanges(data, entry.id)]);
  const stronger: string[] = strengthenedBy(data, entry.id).map((node: SkillTreeNodeDef): string => node.name);
  const facts: string[] = [
    `<div><dt>마나 소모량</dt><dd>${cost(entry)}</dd></div>`,
    `<div><dt>재사용 대기시간</dt><dd>${wait(entry)}</dd></div>`,
    `<div><dt>습득 방법</dt><dd>${howToGet(data, entry)}</dd></div>`,
    `<div><dt>스킬 유형</dt><dd>${groups.length === 0 ? '해당 없음' : esc(list(groups))}</dd></div>`,
  ];
  const changed: string = changes.length === 0 ? '' : `<p class="label">스킬 변경 요소</p><ul class="changes">${changes.map(changeLine).join('')}</ul>`;
  const helped: string = stronger.length === 0 ? '' : `<p class="label">관련 강화 노드</p><p>${esc(list(stronger))}</p>`;
  return `<article class="skill" id="${esc(entry.id.replace(/_/g, '-'))}">
<h3>${esc(entry.name)}</h3>
<p>${esc(entry.description)}</p>
<dl class="facts">${facts.join('')}</dl>
${changed}
${helped}
</article>`;
}

export function skillsPage(data: GuideData): PageBody {
  const skills: SkillDef[] = [...playerSkills(data), skill(data, 'quarrel')];
  return {
    kicker: '가이드',
    title: '스킬',
    lede: '현재 사용할 수 있는 모든 스킬의 효과, 소모량, 습득 방법과 변경 요소를 알아봅니다.',
    description: 'The Lost Storm의 모든 스킬: 효과, 마나 소모량, 재사용 대기시간, 스킬 트리 습득 위치 및 스킬을 변경하는 노드와 아이템.',
    body: [
      section(
        'how',
        '스킬 작동 방식',
        para(
          `처음에는 ${esc(skill(data, 'cleave').name)} 스킬을 보유하며 시간의 전당에서 ${esc(skill(data, 'dodge_roll').name)} 스킬을 배웁니다. 나머지 스킬은 ${link('/guide/tree/', '스킬 트리')}에서 습득하며 첫 번째 빈 슬롯에 자동으로 배치됩니다.`,
          '스킬 트리의 노드나 장착한 무기에 따라 스킬이 다른 형태로 변경될 수 있습니다. 하나의 스킬에는 스킬 트리의 변경 노드를 한 번에 하나만 적용할 수 있습니다. 무기에 의한 변경은 추가로 적용되며, 석궁을 장착하면 다른 조건과 관계없이 베기 스킬이 쇠뇌살 스킬로 변경됩니다.',
          '스킬 유형은 해당 스킬이 속하는 분류입니다. 번개 스킬 피해량을 증가시키는 노드는 번개 유형에 속하는 모든 스킬을 강화합니다.',
        ),
      ),
      section(
        'table',
        '한눈에 보기',
        table({ head: ['스킬', '마나 소모량', '재사용 대기시간', '습득 방법'], rows: skills.map((entry: SkillDef): string[] => [`<a href="#${esc(entry.id.replace(/_/g, '-'))}">${esc(entry.name)}</a>`, cost(entry), wait(entry), howToGet(data, entry)]) }),
      ),
      section('all', '전체 스킬', skills.map((entry: SkillDef): string => skillCard(data, entry)).join('\n')),
    ].join('\n'),
  };
}
