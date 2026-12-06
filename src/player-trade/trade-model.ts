import type { TradeClose, TradeFrame, TradeGoods, TradeItem, TradeRefusal, TradeSide } from './trade-protocol.ts';
import { TRADE_LIMITS } from './trade-protocol.ts';

export const TRADE_MODEL = {
  changeLockMs: 1200,
  msPerSecond: 1000,
  noteMs: 4500,
} as const;

export type NoteTone = 'note' | 'done' | 'refusal';

export interface TradeNote {
  readonly text: string;
  readonly tone: NoteTone;
}

export interface Incoming {
  readonly from: string;
  readonly name: string;
  readonly expiresAt: number;
}

export interface OpenTrade {
  readonly with: string;
  readonly name: string;
  readonly revision: number;
  readonly mine: TradeSide;
  readonly theirs: TradeSide;
  readonly countdownEndsAt: number | null;
  readonly changedAt: number | null;
}

export interface TradeState {
  readonly incoming: Incoming | null;
  readonly asking: string | null;
  readonly open: OpenTrade | null;
  readonly note: TradeNote | null;
}

export const NO_TRADE: TradeState = { incoming: null, asking: null, open: null, note: null };

export type TradeCard = { readonly kind: 'none' } | { readonly kind: 'incoming'; readonly incoming: Incoming } | { readonly kind: 'asking'; readonly name: string } | { readonly kind: 'note'; readonly note: TradeNote };

export function tradeCard(state: TradeState, noteAge: number): TradeCard {
  if (state.incoming !== null) return { kind: 'incoming', incoming: state.incoming };
  if (state.open !== null) return { kind: 'none' };
  if (state.asking !== null) return { kind: 'asking', name: state.asking };
  if (state.note !== null && noteAge < TRADE_MODEL.noteMs) return { kind: 'note', note: state.note };
  return { kind: 'none' };
}

export function tradeBusy(state: TradeState): boolean {
  return state.open !== null || state.asking !== null;
}

export function askingText(name: string): string {
  return `${name}님의 응답을 기다리는 중입니다.`;
}

const EMPTY_SIDE: TradeSide = { items: [], gold: 0, confirmed: false };

const REFUSAL_TEXT: Readonly<Record<TradeRefusal, string>> = {
  unsupported: '상대방이 게임을 새로고침해야 거래할 수 있습니다.',
  not_here: '거래는 은신처에서 할 수 있습니다.',
  no_such_player: '해당 플레이어가 떠났습니다.',
  self: '자기 자신과 거래할 수 없습니다.',
  not_accepting: '상대방이 거래 요청을 받지 않습니다.',
  busy: '한쪽이 이미 거래 중입니다.',
  too_far: '거래하려면 상대방에게 가까이 이동하세요.',
  slow_down: '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.',
  changed: '거래 물품이 변경되었습니다. 확인하기 전에 다시 살펴보세요.',
  no_trade: '해당 거래는 종료되었습니다.',
  no_room: '가방이 가득 찼습니다. 거래 전에 공간을 확보하세요.',
  no_character: '거래하려면 캐릭터가 필요합니다.',
  too_many: `한 번에 최대 ${String(TRADE_LIMITS.items)}개의 아이템을 거래할 수 있습니다.`,
  repeated: '이미 거래에 추가된 아이템입니다.',
  not_yours: '더 이상 해당 아이템을 거래할 수 없습니다.',
  story: '스토리 아이템은 거래할 수 없습니다.',
  not_enough_gold: '골드가 부족합니다.',
};

const CLOSE_TEXT: Readonly<Record<TradeClose, string>> = {
  cancelled: '거래가 취소되었습니다.',
  declined: '상대방이 거래를 거절했습니다.',
  expired: '거래 요청이 만료되었습니다.',
  walked_away: '상대방과 너무 멀어져 거래가 취소되었습니다.',
  left: '상대방이 떠나 거래가 취소되었습니다.',
  disconnected: '연결이 끊겨 거래가 취소되었습니다.',
  failed: '거래를 완료하지 못했습니다. 교환된 물품은 없습니다.',
};

export function refusalText(reason: TradeRefusal): string {
  return REFUSAL_TEXT[reason];
}

export function closeText(reason: TradeClose): string {
  return CLOSE_TEXT[reason];
}

function sameGoods(a: TradeGoods, b: TradeGoods): boolean {
  return a.gold === b.gold && a.items.length === b.items.length && a.items.every((item: TradeItem, index: number): boolean => item.id === b.items[index]?.id);
}

function goodsLine(goods: TradeGoods): string {
  const parts: string[] = [];
  if (goods.items.length > 0) parts.push(goods.items.length === 1 ? '아이템 1개' : `아이템 ${String(goods.items.length)}개`);
  if (goods.gold > 0) parts.push(`${String(goods.gold)} 골드`);
  return parts.length === 0 ? '없음' : parts.join(', ');
}

export function doneText(gave: TradeGoods, got: TradeGoods): string {
  return `거래 완료. 지급: ${goodsLine(gave)} / 수령: ${goodsLine(got)}.`;
}

function withSides(state: TradeState, frame: Extract<TradeFrame, { type: 'trade_state' }>, now: number): TradeState {
  if (state.open === null) return state;
  const changed: boolean = !sameGoods(state.open.theirs, frame.theirs);
  return {
    ...state,
    open: { ...state.open, revision: frame.revision, mine: frame.mine, theirs: frame.theirs, countdownEndsAt: frame.countdownEndsAt, changedAt: changed ? now : state.open.changedAt },
    note: changed ? { text: `${state.open.name}님이 거래 물품을 변경했습니다. 확인하기 전에 다시 살펴보세요.`, tone: 'note' } : state.note,
  };
}

export function tradeStep(state: TradeState, frame: TradeFrame, now: number): TradeState {
  switch (frame.type) {
    case 'trade_asked':
      return { ...state, incoming: { from: frame.from, name: frame.name, expiresAt: frame.expiresAt } };
    case 'trade_open':
      return { incoming: null, asking: null, note: null, open: { with: frame.with, name: frame.name, revision: 0, mine: EMPTY_SIDE, theirs: EMPTY_SIDE, countdownEndsAt: null, changedAt: null } };
    case 'trade_state':
      return withSides(state, frame, now);
    case 'trade_refused':
      return { ...state, asking: state.open === null ? null : state.asking, note: { text: refusalText(frame.reason), tone: 'refusal' } };
    case 'trade_closed':
      return { incoming: null, asking: null, open: null, note: { text: closeText(frame.reason), tone: 'refusal' } };
    case 'trade_done':
      return { incoming: null, asking: null, open: null, note: { text: doneText(frame.gave, frame.got), tone: 'done' } };
  }
  return state;
}

export function asked(state: TradeState, name: string): TradeState {
  return { ...state, asking: name, note: { text: `${name}님에게 거래를 요청했습니다.`, tone: 'note' } };
}

export function expire(state: TradeState, now: number): TradeState {
  if (state.incoming === null || state.incoming.expiresAt > now) return state;
  return { ...state, incoming: null };
}

export function gone(state: TradeState): TradeState {
  if (state.open === null && state.incoming === null && state.asking === null) return state;
  return { incoming: null, asking: null, open: null, note: state.open === null ? null : { text: closeText('disconnected'), tone: 'refusal' } };
}

export function parseGold(text: string): number | null {
  const trimmed: string = text.trim();
  if (trimmed === '') return 0;
  if (!/^\d+$/.test(trimmed)) return null;
  const gold: number = Number(trimmed);
  return gold <= TRADE_LIMITS.gold ? gold : null;
}

export type ConfirmBlock = 'none' | 'confirmed' | 'changed' | 'no_room' | 'empty';

export function confirmBlock(open: OpenTrade, freeSlots: number, now: number): ConfirmBlock {
  if (open.mine.confirmed) return 'confirmed';
  if (open.changedAt !== null && now - open.changedAt < TRADE_MODEL.changeLockMs) return 'changed';
  if (open.mine.items.length === 0 && open.mine.gold === 0 && open.theirs.items.length === 0 && open.theirs.gold === 0) return 'empty';
  if (freeSlots + open.mine.items.length < open.theirs.items.length) return 'no_room';
  return 'none';
}

function roomText(short: number): string {
  return `가방 공간이 부족합니다. 아이템 ${String(short)}개를 더 보관할 공간을 확보하세요.`;
}

export function blockText(block: ConfirmBlock, open: OpenTrade, freeSlots: number): string | null {
  switch (block) {
    case 'none':
      return null;
    case 'confirmed':
      return open.theirs.confirmed ? '양쪽 모두 확인했습니다.' : `${open.name}님의 확인을 기다리는 중입니다.`;
    case 'changed':
      return '거래 물품이 방금 변경되었습니다.';
    case 'empty':
      return '거래할 아이템이나 골드를 추가하세요.';
    case 'no_room':
      return roomText(open.theirs.items.length - open.mine.items.length - freeSlots);
  }  return null;
}

export function secondsLeft(endsAt: number, now: number): number {
  return Math.max(0, Math.ceil((endsAt - now) / TRADE_MODEL.msPerSecond));
}
