import type { Content, SkillTreeNodeDef, SpecialtyDef } from '../../sim/content/types.ts';
import { canAllocate, joinBlock } from '../../sim/progression.ts';
import { closingSpecialties } from '../../sim/specialty.ts';
import type { JoinBlock, RefundBlock } from '../../sim/progression.ts';
import { promptText, use } from './prompts.ts';

export const TREE_NODE_COST: number = 1;

export type TreeNodeStatus =
  | { readonly kind: 'allocated' }
  | { readonly kind: 'available' }
  | { readonly kind: 'no_points' }
  | { readonly kind: 'locked'; readonly needs: JoinBlock }
  | { readonly kind: 'closed'; readonly chosen: readonly string[] };

export function treeNodeStatus(content: Content, allocated: readonly string[], skillPoints: number, node: SkillTreeNodeDef): TreeNodeStatus {
  if (allocated.includes(node.id)) return { kind: 'allocated' };
  const closing: readonly SpecialtyDef[] = closingSpecialties(content, allocated, node);
  if (closing.length > 0) return { kind: 'closed', chosen: closing.map((entry: SpecialtyDef): string => entry.name) };
  const needs: JoinBlock | null = joinBlock(content, allocated, node);
  if (needs !== null) return { kind: 'locked', needs };
  return canAllocate(content, allocated, skillPoints, node.id) ? { kind: 'available' } : { kind: 'no_points' };
}

export function costLine(): string {
  return `필요 스킬 포인트: ${TREE_NODE_COST}`;
}

const SETTLED_LINES: Readonly<Record<Exclude<TreeNodeStatus['kind'], 'locked' | 'closed'>, string>> = {
  allocated: '습득 완료',
  available: 'allocate',
  no_points: '사용 가능한 스킬 포인트가 없습니다',
};

const LOCKED_LINES: Readonly<Record<JoinBlock, string>> = {
  begin: '먼저 시작 노드를 선택하세요',
  connect: '습득한 노드에 연결하세요',
  branch: '가장 큰 연결 노드 그룹만 확장할 수 있습니다',
};

function spokenList(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1] ?? ''}`;
}

export function closedLine(chosen: readonly string[]): string {
  return `잠김 · 현재 ${spokenList(chosen)} 선택 중 · 이 노드를 선택하려면 하나를 반환하세요`;
}

export function statusLine(status: TreeNodeStatus, touch: boolean): string {
  if (status.kind === 'locked') return LOCKED_LINES[status.needs];
  if (status.kind === 'closed') return closedLine(status.chosen);
  if (status.kind === 'available') return promptText(touch, use(SETTLED_LINES.available));
  return SETTLED_LINES[status.kind];
}

const TAKEN_LINES: Readonly<Record<RefundBlock, string>> = {
  not_held: '습득함',
  split: '습득함 · 반환하면 이후 연결 노드가 끊어집니다',
  root: '습득함 · 모든 습득 노드의 시작점입니다',
};

export function takenLine(block: RefundBlock | null): string {
  return block === null ? '습득함' : TAKEN_LINES[block];
}

export function lockedLine(status: TreeNodeStatus, steps: number, touch: boolean): string {
  const line: string = statusLine(status, touch);
  return steps > 0 && status.kind !== 'closed' ? `${line} · ${steps * TREE_NODE_COST} points along the lit route` : line;
}

export function pointsPrompt(points: number, held: number): string {
  if (held === 0) return '시작 노드를 선택하세요';
  return `${points} ${points === 1 ? 'point' : 'points'}: choose a place`;
}
