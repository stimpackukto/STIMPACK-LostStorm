import type { ChartPath, SkillTreeNodeDef, TreeNodeKind } from '../../../sim/content/types.ts';
import { isStartingPlace } from '../../../sim/progression.ts';
import type { GuideData } from '../data.ts';
import { pointsAtLevel, respecCost, skill } from '../data.ts';
import { esc, kbd, link, list, para, section, table } from '../html.ts';
import type { PageBody } from '../layout.ts';
import { treePicture } from '../tree-picture.ts';

export const TREE_PAGE = {
  pointLevels: [2, 5, 8, 10, 15, 20],
  respecLevels: [5, 10, 15, 20],
} as const;

function count(data: GuideData, kind: TreeNodeKind): number {
  return data.content.skillTree.filter((node: SkillTreeNodeDef): boolean => node.kind === kind).length;
}

function pathPlaces(data: GuideData, pathId: string): readonly SkillTreeNodeDef[] {
  return data.content.skillTree.filter((node: SkillTreeNodeDef): boolean => node.path === pathId);
}

function pathRow(data: GuideData, entry: ChartPath): string[] {
  const places: readonly SkillTreeNodeDef[] = pathPlaces(data, entry.id);
  const start: string = places.filter(isStartingPlace).map((node: SkillTreeNodeDef): string => node.name).join(', ');
  const keystone: string = places.filter((node: SkillTreeNodeDef): boolean => node.kind === 'keystone').map((node: SkillTreeNodeDef): string => node.name).join(', ');
  const unlocks: string[] = places.flatMap((node: SkillTreeNodeDef): string[] => (node.unlock === null ? [] : [skill(data, node.unlock).name]));
  return [`<span style="color: ${esc(entry.tint)}">${esc(entry.name)}</span>`, esc(entry.description), esc(start), esc(list(unlocks)), esc(keystone)];
}

function keystoneRows(data: GuideData): string[][] {
  return data.content.skillTree.filter((node: SkillTreeNodeDef): boolean => node.kind === 'keystone').map((node: SkillTreeNodeDef): string[] => [esc(node.name), esc(node.description)]);
}

function sharedChanges(data: GuideData): string[] {
  const bySkill: Map<string, string[]> = new Map<string, string[]>();
  for (const node of data.content.skillTree) {
    for (const variant of node.variants) {
      const names: string[] = bySkill.get(variant.skill) ?? [];
      names.push(node.name);
      bySkill.set(variant.skill, names);
    }
  }
  return [...bySkill.entries()].filter(([, names]: [string, string[]]): boolean => names.length > 1).map(([skillId, names]: [string, string[]]): string => `<b>${esc(skill(data, skillId).name)}</b>: ${esc(list(names))}`);
}

function variantCount(data: GuideData): number {
  return data.content.skillTree.filter((node: SkillTreeNodeDef): boolean => node.variants.length > 0).length;
}

export function treePage(data: GuideData): PageBody {
  const per: number = data.content.chart.pointsPerLevel;
  const grants: number = data.content.chart.grants.reduce((sum: number, grant): number => sum + grant.points, 0);
  const respec = data.content.chart.respec;
  const minors: number = count(data, 'minor');
  const notables: number = count(data, 'notable');
  const keystones: number = count(data, 'keystone');
  return {
    kicker: '가이드',
    title: '스킬 트리',
    lede: '스킬 포인트 사용법, 다섯 가지 성장 경로의 연결 방식과 초기화 비용을 알아봅니다.',
    description: 'The Lost Storm 스킬 트리 가이드: 레벨별 포인트, 성장 경로, 주요 노드와 핵심 특성, 스킬 변경 규칙 및 초기화 비용.',
    body: [
      section(
        'whole',
        '전체 스킬 트리',
        [
          `<figure class="tree">${treePicture(data.content, [], '전체 스킬 트리')}<figcaption>스킬 트리의 전체 노드입니다. 큰 원은 주요 노드, 가장 큰 원은 핵심 특성입니다.</figcaption></figure>`,
          para(`게임에서 ${kbd('T')} 키로 열 수 있습니다. 총 ${minors + notables + keystones}개의 노드가 있습니다. 일반 노드 ${minors}개, 스킬을 습득하거나 변경하는 주요 노드 ${notables}개, 장단점을 함께 부여하여 플레이 방식을 바꾸는 핵심 특성 ${keystones}개로 구성됩니다.`),
        ].join('\n'),
      ),
      section(
        'points',
        '스킬 포인트',
        [
          para(`레벨마다 포인트를 ${per}개 얻습니다. 첫 순간을 완료하고 수호자의 첫 가르침을 받으면 추가로 ${grants}개를 얻습니다. 노드 하나를 활성화할 때 포인트 하나가 필요하며 다른 용도는 없습니다.`),
          table({ head: ['레벨', '누적 포인트'], rows: TREE_PAGE.pointLevels.map((level: number): string[] => [String(level), String(pointsAtLevel(data.content, level))]) }),
        ].join('\n'),
      ),
      section(
        'paths',
        '다섯 가지 성장 경로',
        [
          para('스킬 트리는 중심을 둘러싼 다섯 가지 경로로 구성됩니다. 각 경로는 스킬을 습득하는 주요 노드에서 시작하며 원하는 경로를 선택할 수 있습니다. 이후 이미 활성화한 노드에 인접한 노드만 선택할 수 있습니다. 바깥쪽으로 성장하면서 다른 경로로 분기하여 빌드를 구성할 수 있습니다.'),
          table({ head: ['경로', '특징', '시작 노드', '습득 스킬', '핵심 특성'], rows: data.content.chart.paths.map((entry: ChartPath): string[] => pathRow(data, entry)), className: 'wide' }),
          para('인접한 경로 사이에는 연결 노드가 있어 다른 경로로 넘어갈 수 있습니다.'),
        ].join('\n'),
      ),
      section(
        'keystones',
        '핵심 특성',
        [para('핵심 특성은 각 경로의 끝에 있습니다. 강력한 효과와 함께 불이익도 부여하므로 활성화하기 전에 확인하세요.'), table({ head: ['핵심 특성', '효과'], rows: keystoneRows(data) })].join('\n'),
      ),
      section(
        'one-change',
        '스킬당 하나의 변경 효과',
        [
          para(`${variantCount(data)}개의 주요 노드가 스킬의 형태를 변경합니다. 스킬 하나에는 한 번에 하나의 변경 노드만 적용할 수 있습니다. 해당 노드를 반환하기 전까지 같은 스킬을 변경하는 다른 노드는 선택할 수 없습니다. 동일한 스킬을 변경하는 노드는 다음과 같습니다:`),
          `<ul>${sharedChanges(data).map((line: string): string => `<li>${line}</li>`).join('')}</ul>`,
          para(`모든 변경 효과는 ${link('/guide/skills/', '스킬')} 페이지에서 확인할 수 있습니다.`),
        ].join('\n'),
      ),
      section(
        'respec',
        '스킬 트리 초기화',
        [
          para(`활성화된 노드의 연결이 유지되면 개별 노드를 반환할 수 있으며 전체 스킬 트리를 한 번에 초기화할 수도 있습니다. 두 방식 모두 포인트당 기본 ${respec.goldPerPoint}골드에 캐릭터 레벨당 ${respec.goldPerLevel}골드가 추가됩니다. 반환된 포인트는 다시 사용할 수 있습니다.`),
          table({
            head: ['레벨', '개별 노드', '전체 초기화'],
            rows: TREE_PAGE.respecLevels.map((level: number): string[] => [String(level), `${respecCost(data, level, 1)}골드`, `${respecCost(data, level, pointsAtLevel(data.content, level))}골드`]),
          }),
        ].join('\n'),
      ),
    ].join('\n'),
  };
}
