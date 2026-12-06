import type { ChartPath, Content, SkillTreeNodeDef, SpecialtyDef } from '../../sim/content/types.ts';
import { heldSpecialties, specialtyOf } from '../../sim/specialty.ts';
import { createNameView } from './chart-label.ts';
import type { NameView } from './chart-label.ts';
import { specialtyLabels } from './chart-model.ts';
import type { ChartPoint, SpecialtyLabel } from './chart-model.ts';

export const TREE_SPECIALTY = {
  nameClass: 'chart-path-name specialty',
} as const;

export interface SpecialtyName {
  readonly id: string;
  readonly view: NameView;
}

function pathOf(content: Content, node: SkillTreeNodeDef): ChartPath | undefined {
  return content.chart.paths.find((entry: ChartPath): boolean => entry.id === node.path);
}

function specialtyFor(content: Content, node: SkillTreeNodeDef): SpecialtyDef | null {
  return node.specialty === null ? null : specialtyOf(content, node.specialty);
}

export function placeHome(content: Content, node: SkillTreeNodeDef): string {
  if (node.common !== null) return content.chart.common.name;
  const specialty: SpecialtyDef | null = specialtyFor(content, node);
  if (specialty !== null) return specialty.name;
  return pathOf(content, node)?.name ?? node.kind;
}

export function specialtyLine(content: Content, node: SkillTreeNodeDef): string | null {
  const path: ChartPath | undefined = pathOf(content, node);
  if (specialtyFor(content, node) === null || path === undefined) return null;
  return `${path.name} 계열 전문화입니다. 전체 스킬 트리에서 최대 ${content.chart.specialtyLimit}개의 전문화를 선택할 수 있습니다.`;
}

export function createSpecialtyNames(content: Content, host: HTMLElement, place: (point: ChartPoint) => ChartPoint): SpecialtyName[] {
  return specialtyLabels(content).map((entry: SpecialtyLabel): SpecialtyName => ({ id: entry.specialty.id, view: createNameView(host, entry.specialty.name, entry.tint, place(entry.at), null, TREE_SPECIALTY.nameClass, false) }));
}

export function markSpecialtyNames(content: Content, names: readonly SpecialtyName[], allocated: readonly string[]): void {
  const chosen: readonly string[] = heldSpecialties(content, allocated);
  const full: boolean = chosen.length >= content.chart.specialtyLimit;
  for (const entry of names) {
    entry.view.mark('closed', full && !chosen.includes(entry.id));
    entry.view.mark('chosen', chosen.includes(entry.id));
  }
}
