import type { CreateRefusal } from '../backend/characters-api.ts';
import type { RemoveOutcome } from '../backend/roster-store.ts';
import { ROSTER } from '../backend/roster.ts';
import type { Roster, Slot } from '../backend/roster.ts';
import { NAME_MESSAGES } from './lobby-model.ts';

export const STRIP_TEXT = {
  heading: '캐릭터 목록',
  unnamed: '깨어난 자',
  fresh: '아직 깨어나지 않음',
  levelLabel: '레벨',
  newCharacter: '새 캐릭터',
  newDetail: '이름과 캐릭터를 선택하세요.',
  firstFirst: '첫 캐릭터의 이름을 정하거나 플레이를 시작하세요.',
  offAccount: '계정에 빈 슬롯이 없어 등록되지 않았습니다.',
  create: '생성',
  cancel: '취소',
  choose: '자동 추천',
  placeholder: '캐릭터 이름',
  full: `이 계정에는 이미 캐릭터가 ${String(ROSTER.max)}명 있습니다.`,
  unreachable: '서버에 연결할 수 없습니다. 잠시 후 다시 시도하세요.',
  deleteLabel: '캐릭터 삭제',
  deleteYes: '영구 삭제',
  startOverYes: '삭제하고 다시 시작',
  keep: '캐릭터 유지',
  listed: '캐릭터의 경매장 거래가 남아 있습니다. 등록 상품을 취소하고 대기 물품을 먼저 수령하세요.',
  offline: '서버에 연결할 수 없어 삭제되지 않았습니다. 잠시 후 다시 시도하세요.',
} as const;

export interface HeroNames {
  readonly name: (id: string) => string | null;
}

export type CardView =
  | { readonly kind: 'character'; readonly key: string; readonly name: string; readonly detail: string; readonly active: boolean; readonly note: string | null }
  | { readonly kind: 'empty'; readonly key: string; readonly name: string; readonly detail: string; readonly open: boolean; readonly note: string | null };

export interface LiveCharacter {
  readonly name: string | null;
  readonly hero: string | null;
  readonly level: number | null;
}

export interface StripFacts {
  readonly roster: Roster;
  readonly heroes: HeroNames;
  readonly firstOnServer: boolean;
  readonly accountFull: boolean;
  readonly live: LiveCharacter;
}

export const EMPTY_KEY: string = 'new';

function shownSlot(slot: Slot, facts: StripFacts): Slot {
  if (slot.key !== facts.roster.active) return slot;
  return { ...slot, name: facts.live.name ?? slot.name, hero: facts.live.hero, level: facts.live.level };
}

function detailOf(slot: Slot, heroes: HeroNames): string {
  const hero: string | null = slot.hero === null ? null : heroes.name(slot.hero);
  if (slot.level === null) return hero === null ? STRIP_TEXT.fresh : `${STRIP_TEXT.fresh} · ${hero}`;
  return hero === null ? `${STRIP_TEXT.levelLabel} ${slot.level}` : `${STRIP_TEXT.levelLabel} ${slot.level} · ${hero}`;
}

export function canCreate(facts: StripFacts): boolean {
  return facts.roster.slots.length < ROSTER.max && facts.firstOnServer;
}

export function stripCards(facts: StripFacts): readonly CardView[] {
  const cards: CardView[] = facts.roster.slots.map((stored: Slot): CardView => {
    const slot: Slot = shownSlot(stored, facts);
    return {
      kind: 'character',
      key: slot.key,
      name: slot.name ?? STRIP_TEXT.unnamed,
      detail: detailOf(slot, facts.heroes),
      active: slot.key === facts.roster.active,
      note: slot.id === null && !slot.legacy && facts.accountFull ? STRIP_TEXT.offAccount : null,
    };
  });
  if (facts.roster.slots.length < ROSTER.max) {
    const open: boolean = canCreate(facts);
    cards.push({ kind: 'empty', key: EMPTY_KEY, name: STRIP_TEXT.newCharacter, detail: STRIP_TEXT.newDetail, open, note: open ? null : STRIP_TEXT.firstFirst });
  }
  return cards;
}

export function sameCards(left: readonly CardView[] | null, right: readonly CardView[]): boolean {
  if (left === null || left.length !== right.length) return false;
  return left.every((card: CardView, index: number): boolean => {
    const other: CardView | undefined = right[index];
    if (other === undefined || card.kind !== other.kind) return false;
    if (card.key !== other.key || card.name !== other.name || card.detail !== other.detail || card.note !== other.note) return false;
    if (card.kind === 'character' && other.kind === 'character') return card.active === other.active;
    if (card.kind === 'empty' && other.kind === 'empty') return card.open === other.open;
    return false;
  });
}

export function createRefusalText(reason: CreateRefusal): string {
  return reason === 'character_limit' ? STRIP_TEXT.full : NAME_MESSAGES[reason];
}

export interface DeleteWording {
  readonly ask: string;
  readonly yes: string;
}

export function deleteWording(name: string, only: boolean): DeleteWording {
  if (only) return { ask: `다시 시작하시겠습니까? ${name} 캐릭터와 소지품이 영구 삭제됩니다.`, yes: STRIP_TEXT.startOverYes };
  return { ask: `${name} 캐릭터를 삭제하시겠습니까? 캐릭터와 소지품이 영구 삭제됩니다.`, yes: STRIP_TEXT.deleteYes };
}

export function removeRefusalText(outcome: RemoveOutcome, name: string): string | null {
  if (outcome === 'removed') return null;
  return outcome === 'listed' ? `${name} ${STRIP_TEXT.listed}` : STRIP_TEXT.offline;
}
