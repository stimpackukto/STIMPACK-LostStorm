import { HOST } from '../host.ts';

export const FIXED_ACTIONS = ['inventory', 'character', 'tree', 'map', 'minimap', 'ladder', 'flask1', 'flask2', 'flask3', 'flask4', 'flask5', 'pause', 'frameRate', 'names'] as const;
export type FixedAction = (typeof FIXED_ACTIONS)[number];
export const FLASK_ACTIONS: readonly FixedAction[] = ['flask1', 'flask2', 'flask3', 'flask4', 'flask5'];
export type SkillAction = 'primary' | `skill:${number}`;
export const MOVE_ACTIONS = ['moveUp', 'moveLeft', 'moveDown', 'moveRight'] as const;
export type MoveAction = (typeof MOVE_ACTIONS)[number];
export type ActionId = FixedAction | SkillAction | MoveAction;

export const MOVEMENTS = ['click', 'keys'] as const;
export type Movement = (typeof MOVEMENTS)[number];
export const DEFAULT_MOVEMENT: Movement = 'click';

export type ActionGroup = 'Movement' | 'Combat' | 'Flasks' | 'Panels' | 'System';
export const ACTION_GROUPS: readonly ActionGroup[] = ['Movement', 'Combat', 'Flasks', 'Panels', 'System'];

export interface ActionDef {
  readonly id: ActionId;
  readonly label: string;
  readonly group: ActionGroup;
  readonly defaults: readonly string[];
  readonly locked: boolean;
}

export interface SlotDefault {
  readonly name: string;
  readonly bindings: readonly string[];
}

export type Overrides = Readonly<Record<string, readonly string[]>>;

export interface ResolvedKeys {
  readonly table: readonly ActionDef[];
  actionOf(binding: string): ActionId | null;
  bindingsOf(action: ActionId): readonly string[];
  labelOf(action: ActionId): string;
}

export type RebindResult =
  | { readonly kind: 'ok'; readonly overrides: Overrides }
  | { readonly kind: 'conflict'; readonly with: ActionDef }
  | { readonly kind: 'refused'; readonly reason: string };

export const BINDING = {
  leftMouse: 'mouse_left',
  rightMouse: 'mouse_right',
  escape: 'Escape',
  maxLength: 24,
} as const;

export const PRIMARY_LABELS: Readonly<Record<Movement, string>> = { click: '이동 / 공격', keys: '공격' };

interface MoveDef {
  readonly id: MoveAction;
  readonly label: string;
  readonly code: string;
}

const MOVE_DEFS: readonly MoveDef[] = [
  { id: 'moveUp', label: '위로 이동', code: 'KeyW' },
  { id: 'moveLeft', label: '왼쪽으로 이동', code: 'KeyA' },
  { id: 'moveDown', label: '아래로 이동', code: 'KeyS' },
  { id: 'moveRight', label: '오른쪽으로 이동', code: 'KeyD' },
];

const MOVE_CODES: ReadonlySet<string> = new Set<string>(MOVE_DEFS.map((def: MoveDef): string => def.code));

const RESERVED: ReadonlySet<string> = new Set<string>([BINDING.leftMouse, 'ShiftLeft', 'ShiftRight', 'Enter', 'NumpadEnter']);

const FIXED_DEFS: readonly (Omit<ActionDef, 'locked'> & { readonly group: ActionGroup })[] = [
  { id: 'flask1', label: '물약 1', group: 'Flasks', defaults: ['Digit1'] },
  { id: 'flask2', label: '물약 2', group: 'Flasks', defaults: ['Digit2'] },
  { id: 'flask3', label: '물약 3', group: 'Flasks', defaults: ['Digit3'] },
  { id: 'flask4', label: '물약 4', group: 'Flasks', defaults: ['Digit4'] },
  { id: 'flask5', label: '물약 5', group: 'Flasks', defaults: ['Digit5'] },
  { id: 'inventory', label: '인벤토리', group: 'Panels', defaults: ['KeyI'] },
  { id: 'character', label: '캐릭터', group: 'Panels', defaults: ['KeyC'] },
  { id: 'tree', label: '스킬 트리', group: 'Panels', defaults: ['KeyT'] },
  { id: 'map', label: '월드 지도', group: 'Panels', defaults: ['KeyM'] },
  { id: 'minimap', label: '미니맵', group: 'Panels', defaults: ['Tab'] },
  { id: 'ladder', label: '순위표', group: 'Panels', defaults: ['KeyL'] },
  { id: 'pause', label: '메뉴', group: 'System', defaults: [BINDING.escape, ...HOST.menuKeys] },
  { id: 'frameRate', label: '프레임률', group: 'System', defaults: ['F3'] },
  { id: 'names', label: '아이템 이름 표시', group: 'System', defaults: ['AltLeft', 'AltRight'] },
];

export function isSkillAction(action: ActionId): boolean {
  return action === 'primary' || action.startsWith('skill:');
}

export function flaskAction(slot: number): FixedAction | null {
  return FLASK_ACTIONS[slot] ?? null;
}

export function slotAction(slot: number): SkillAction {
  return slot === 0 ? 'primary' : `skill:${slot}`;
}

export interface Shipped {
  readonly flasks: number;
  readonly ladder: boolean;
}

function shipped(def: ActionDef, build: Shipped): boolean {
  if (def.id === 'ladder') return build.ladder;
  const index: number = FLASK_ACTIONS.findIndex((action: FixedAction): boolean => action === def.id);
  return index < 0 || index < build.flasks;
}

export function actionTable(slots: readonly SlotDefault[], build: Shipped, movement: Movement = DEFAULT_MOVEMENT): readonly ActionDef[] {
  const byKeys: boolean = movement === 'keys';
  const moves: ActionDef[] = MOVE_DEFS.map((def: MoveDef): ActionDef => ({ id: def.id, label: def.label, group: 'Movement', defaults: byKeys ? [def.code] : [], locked: !byKeys }));
  const skills: ActionDef[] = slots.map(
    (slot: SlotDefault, index: number): ActionDef =>
      index === 0
        ? { id: 'primary', label: PRIMARY_LABELS[movement], group: 'Combat', defaults: [BINDING.leftMouse], locked: true }
        : { id: slotAction(index), label: slot.name, group: 'Combat', defaults: byKeys ? slot.bindings.filter((code: string): boolean => !MOVE_CODES.has(code)) : slot.bindings, locked: false },
  );
  const fixed: ActionDef[] = FIXED_DEFS.map((def): ActionDef => Object.assign({ locked: false }, def)).filter((def: ActionDef): boolean => shipped(def, build));
  const combat: ActionDef[] = [...skills, ...fixed.filter((def: ActionDef): boolean => def.group === 'Combat')];
  return [...moves, ...combat, ...fixed.filter((def: ActionDef): boolean => def.group !== 'Combat')];
}

export function freeMoveKeys(overrides: Overrides): Overrides {
  const kept: [string, readonly string[]][] = Object.entries(overrides).map(([action, codes]: [string, readonly string[]]): [string, readonly string[]] => [action, codes.filter((code: string): boolean => !MOVE_CODES.has(code))]);
  return Object.fromEntries(kept.filter(([, codes]: [string, readonly string[]]): boolean => codes.length > 0));
}

export function isBindingCode(value: string): boolean {
  return value.length > 0 && value.length <= BINDING.maxLength && /^[A-Za-z0-9_]+$/.test(value);
}

function bindingsFrom(def: ActionDef, overrides: Overrides): readonly string[] {
  if (def.locked) return def.defaults;
  const own: readonly string[] | undefined = overrides[def.id];
  if (own !== undefined) return own;
  const claimed: ReadonlySet<string> = new Set<string>(Object.values(overrides).flat());
  return def.defaults.filter((code: string): boolean => !claimed.has(code));
}

function collisions(table: readonly ActionDef[], overrides: Overrides): number {
  const seen: Set<string> = new Set<string>();
  let count = 0;
  for (const def of table) {
    for (const code of bindingsFrom(def, overrides)) {
      if (seen.has(code)) count += 1;
      seen.add(code);
    }
  }
  return count;
}

function allowed(def: ActionDef, list: readonly string[]): boolean {
  return list.every((code: string): boolean => isBindingCode(code) && !RESERVED.has(code) && (code !== BINDING.escape || def.id === 'pause') && (code !== BINDING.rightMouse || isSkillAction(def.id)));
}

export function sanitizeOverrides(table: readonly ActionDef[], raw: Overrides): Overrides {
  let kept: Overrides = {};
  for (const def of table) {
    const list: readonly string[] | undefined = raw[def.id];
    if (def.locked || list === undefined || list.length === 0 || !allowed(def, list)) continue;
    const next: Overrides = { ...kept, [def.id]: list };
    if (collisions(table, next) <= collisions(table, kept)) kept = next;
  }
  return kept;
}

export function resolveKeys(table: readonly ActionDef[], overrides: Overrides): ResolvedKeys {
  const byCode: Map<string, ActionId> = new Map<string, ActionId>();
  const byAction: Map<ActionId, readonly string[]> = new Map<ActionId, readonly string[]>();
  for (const def of table) {
    const list: readonly string[] = bindingsFrom(def, overrides);
    byAction.set(def.id, list);
    for (const code of list) byCode.set(code, def.id);
  }
  return {
    table,
    actionOf(binding: string): ActionId | null {
      return byCode.get(binding) ?? null;
    },
    bindingsOf(action: ActionId): readonly string[] {
      return byAction.get(action) ?? [];
    },
    labelOf(action: ActionId): string {
      const first: string | undefined = byAction.get(action)?.[0];
      return first === undefined ? '' : keyLabel(first);
    },
  };
}

const NAMED: ReadonlyMap<string, string> = new Map<string, string>([
  [BINDING.leftMouse, '좌클릭'],
  [BINDING.rightMouse, '우클릭'],
  ['mouse_middle', '휠 클릭'],
  ['Escape', 'Esc'],
  ['Space', 'Space'],
  ['Backquote', '`'],
  ['Minus', '-'],
  ['Equal', '='],
  ['BracketLeft', '['],
  ['BracketRight', ']'],
  ['Semicolon', ';'],
  ['Quote', "'"],
  ['Comma', ','],
  ['Period', '.'],
  ['Slash', '/'],
  ['Backslash', '\\'],
  ['ArrowUp', '↑'],
  ['ArrowDown', '↓'],
  ['ArrowLeft', '←'],
  ['ArrowRight', '→'],
  ['AltLeft', 'Alt'],
  ['AltRight', 'Alt'],
]);

export function keyLabel(code: string): string {
  const named: string | undefined = NAMED.get(code);
  if (named !== undefined) return named;
  if (code.startsWith('Key') || code.startsWith('Digit')) return code.replace(/^(Key|Digit)/, '');
  if (code.startsWith('Numpad')) return `Num ${code.slice('Numpad'.length)}`;
  return code;
}

export function rebind(table: readonly ActionDef[], overrides: Overrides, action: ActionId, code: string): RebindResult {
  const target: ActionDef | undefined = table.find((def: ActionDef): boolean => def.id === action);
  if (target === undefined || target.locked) return { kind: 'refused', reason: '해당 동작의 키는 변경할 수 없습니다.' };
  if (!isBindingCode(code)) return { kind: 'refused', reason: '해당 키는 사용할 수 없습니다.' };
  if (RESERVED.has(code)) return { kind: 'refused', reason: `${keyLabel(code)} 키는 예약되어 있습니다.` };
  if (code === BINDING.rightMouse && !isSkillAction(action)) return { kind: 'refused', reason: '마우스 오른쪽 버튼은 스킬에만 지정할 수 있습니다.' };
  if (code === BINDING.escape && action !== 'pause') return { kind: 'refused', reason: 'Esc 키는 패널 및 메뉴 닫기 전용입니다.' };
  const owner: ActionDef | undefined = table.find((def: ActionDef): boolean => def.id !== action && bindingsFrom(def, overrides).includes(code));
  if (owner !== undefined) return { kind: 'conflict', with: owner };
  return { kind: 'ok', overrides: { ...overrides, [action]: [code] } };
}

export function slotName(slot: number): string {
  return slot === 0 ? '이동 / 공격' : `스킬 슬롯 ${slot}`;
}
