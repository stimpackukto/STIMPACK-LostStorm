import { ITEM_SLOTS } from '../../sim/content/types.ts';
import type { LedgerItem } from '../../sim/world/ledger.ts';
import type { ListRefusal } from '../../sim/world/purse.ts';
import type { ItemInstance } from '../../sim/world/types.ts';
import type { AuctionFilters, AuctionRefusal, AuctionRules, AuctionSort, Listing, MyAuction, PriceBasis, PublicSale, Sale } from '../backend/auction-api.ts';

export type AuctionTab = 'browse' | 'sell' | 'mine' | 'history';

export const AUCTION_TABS: readonly AuctionTab[] = ['browse', 'sell', 'mine', 'history'];

export const TAB_NAMES: Readonly<Record<AuctionTab, string>> = { browse: '검색', sell: '판매', mine: '내 상품', history: '거래 내역' };

export type SalesView = { readonly kind: 'loading' } | { readonly kind: 'ready'; readonly sales: readonly PublicSale[] } | { readonly kind: 'missing' };

export const AUCTION_WATCH: { readonly everyMs: number } = {
  everyMs: 120_000,
};

export function peekDue(peekedAt: number | null, now: number, mine: MyAuction | null): boolean {
  if (peekedAt === null) return true;
  if (mine === null) return now - peekedAt >= AUCTION_WATCH.everyMs;
  return mine.listings.length > 0 && now - peekedAt >= AUCTION_WATCH.everyMs;
}

export type LineTone = 'note' | 'done' | 'refusal';

export interface AuctionLine {
  readonly text: string;
  readonly tone: LineTone;
}

export type ChoiceField = 'slot' | 'rarity' | 'sort';

export const SORTS: readonly AuctionSort[] = ['price', 'newest'];

export function choiceFilter(field: ChoiceField, value: string): Partial<AuctionFilters> {
  if (field === 'slot') return { slot: ITEM_SLOTS.find((each: string): boolean => each === value) ?? null };
  if (field === 'rarity') return { rarity: value === '' ? null : value };
  return { sort: SORTS.find((each: AuctionSort): boolean => each === value) ?? 'price' };
}

export const FIRST_PAGE: AuctionFilters = { slot: null, rarity: null, minLevel: null, maxLevel: null, maxPrice: null, sort: 'price', page: 1 };

const MS_PER_MINUTE: number = 60_000;
const MINUTES_PER_HOUR: number = 60;
const PERCENT: number = 100;

const REFUSAL_LINES: Readonly<Record<AuctionRefusal, string>> = {
  bad_request: '경매인이 요청을 이해하지 못했습니다.',
  bad_price: '허용되지 않는 가격입니다.',
  no_such_listing: '해당 상품이 존재하지 않습니다.',
  listing_gone: '해당 상품의 등록이 종료되었습니다.',
  price_changed: '가격이 변경되었습니다. 다시 확인하세요.',
  own_listing: '본인이 등록한 상품입니다.',
  not_enough_gold: '골드가 부족합니다.',
  not_listable: '해당 아이템은 등록할 수 없습니다.',
  no_character: '저장된 캐릭터가 있어야 경매장을 이용할 수 있습니다.',
  too_many_listings: '등록 가능한 상품 수가 한도에 도달했습니다.',
  level_too_low: '판매에 필요한 레벨이 부족합니다.',
  rate_limited: '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.',
  unauthorized: '세션이 종료되었습니다. 새로고침하여 계속하세요.',
};

const PICK_LINES: Readonly<Record<ListRefusal, string>> = {
  empty: '가방이나 창고에서 아이템을 선택하세요.',
  unverified: '장부에 기록되지 않은 아이템은 판매할 수 없습니다. 상점 구매품 및 일부 초기 또는 오프라인 획득품은 기록되지 않습니다.',
  story: '판매할 수 없는 아이템입니다.',
  unidentified: '미감정 아이템은 등록할 수 없습니다. 먼저 감정하세요.',
};

export const RECORDING_LINE: AuctionLine = { text: '아이템을 장부에 기록하고 있습니다. 잠시 후 다시 시도하세요.', tone: 'note' };

export const AUCTION_LINES: {
  readonly closed: AuctionLine;
  readonly failed: AuctionLine;
  readonly noRoom: AuctionLine;
  readonly listed: AuctionLine;
  readonly bought: AuctionLine;
  readonly cancelled: AuctionLine;
  readonly nothing: AuctionLine;
  readonly pick: AuctionLine;
} = {
  closed: { text: '경매장이 닫혀 있습니다.', tone: 'refusal' },
  failed: { text: '경매인이 응답하지 않았습니다. 변경된 내용은 없습니다.', tone: 'refusal' },
  noRoom: { text: '가방이나 창고에 빈 공간을 확보하세요.', tone: 'refusal' },
  listed: { text: '등록 완료', tone: 'done' },
  bought: { text: '구매 완료', tone: 'done' },
  cancelled: { text: '아이템을 돌려받았습니다.', tone: 'done' },
  nothing: { text: '수령할 물품이 없습니다.', tone: 'note' },
  pick: { text: PICK_LINES.empty, tone: 'note' },
};

export function refusalLine(code: AuctionRefusal, rules: AuctionRules | null): AuctionLine {
  if (code === 'level_too_low' && rules !== null && rules.sellLevel > 0) return { text: `판매하려면 레벨 ${rules.sellLevel} 이상이어야 합니다.`, tone: 'refusal' };
  if (code === 'too_many_listings' && rules !== null) return { text: `등록 한도 ${rules.maxListings}개에 도달했습니다. 기존 상품을 취소하거나 판매될 때까지 기다리세요.`, tone: 'refusal' };
  return { text: REFUSAL_LINES[code], tone: 'refusal' };
}

export function suggestionLine(basis: PriceBasis): string {
  if (basis.kind === 'default') return '추천 가격: 유사 상품 기록 없음';
  return basis.count === 1 ? '유사 상품 1개 기준 추천 가격' : `유사 상품 ${basis.count}개 기준 추천 가격`;
}

export function listedLine(open: number, rules: AuctionRules): string {
  return `등록 ${Math.min(open, rules.maxListings)} / ${rules.maxListings}개`;
}

export const UNSELLABLE_HINT: string = "판매 불가: 장부에 기록되지 않은 아이템";

export function pickLine(reason: ListRefusal): AuctionLine {
  return { text: PICK_LINES[reason], tone: reason === 'empty' ? 'note' : 'refusal' };
}

export function priceLine(rules: AuctionRules | null): AuctionLine {
  return rules === null ? { text: '골드 가격을 정수로 입력하세요.', tone: 'refusal' } : { text: `가격을 ${rules.minPrice}~${rules.maxPrice} 골드 사이로 입력하세요.`, tone: 'refusal' };
}

export function collectedLine(gold: number, items: number): AuctionLine {
  const parts: string[] = [];
  if (gold > 0) parts.push(`${gold} 골드`);
  if (items > 0) parts.push(items === 1 ? '아이템 1개' : `아이템 ${items}개`);
  return parts.length === 0 ? AUCTION_LINES.nothing : { text: `수령 완료: ${parts.join(', ')}`, tone: 'done' };
}

export function parsePrice(text: string, rules: AuctionRules | null): number | null {
  const trimmed: string = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const price: number = Number(trimmed);
  if (!Number.isSafeInteger(price) || price < 1) return null;
  if (rules !== null && (price < rules.minPrice || price > rules.maxPrice)) return null;
  return price;
}

export function parseLevel(text: string): number | null {
  const trimmed: string = text.trim();
  if (!/^\d+$/.test(trimmed)) return null;
  const level: number = Number(trimmed);
  return Number.isSafeInteger(level) && level >= 1 ? level : null;
}

export function timeLeft(endsAt: string, now: number): string {
  const minutes: number = Math.max(0, Math.ceil((Date.parse(endsAt) - now) / MS_PER_MINUTE));
  if (minutes <= 0) return '종료 임박';
  if (minutes < MINUTES_PER_HOUR) return `${minutes}분 남음`;
  const hours: number = Math.floor(minutes / MINUTES_PER_HOUR);
  const rest: number = minutes % MINUTES_PER_HOUR;
  return rest === 0 ? `${hours}시간 남음` : `${hours}시간 ${rest}분 남음`;
}

export function listingSub(listing: Pick<Listing, 'listedAt' | 'endsAt'>, now: number): string {
  return listing.endsAt === null ? `등록: ${agoLine(listing.listedAt, now)}` : timeLeft(listing.endsAt, now);
}

export function termsLine(rules: AuctionRules): string {
  const cut: number = Math.round(rules.cut * PERCENT);
  const stay: string = rules.lifeHours === null ? '판매되거나 취소될 때까지 등록이 유지됩니다.' : `등록 기간은 ${rules.lifeHours}시간입니다.`;
  return cut > 0 ? `판매 금액의 ${cut}%가 수수료로 차감됩니다. ${stay}` : stay;
}

export function proceeds(price: number, rules: AuctionRules | null): number {
  return rules === null ? price : price - Math.floor(price * rules.cut);
}

export function saleLine(sale: Sale): string {
  if (sale.outcome === 'cancelled') return '취소됨';
  if (sale.outcome === 'expired') return sale.collected ? '만료 · 반환 완료' : '만료 · 수령 대기';
  return sale.collected ? `판매가 ${sale.price} · 수령액 ${sale.proceeds}` : `판매가 ${sale.price} · ${sale.proceeds} 수령 대기`;
}

const SOMEONE: string = '알 수 없음';
const MINUTES_PER_DAY: number = 1440;

export function agoLine(at: string, now: number): string {
  const minutes: number = Math.max(0, Math.floor((now - Date.parse(at)) / MS_PER_MINUTE));
  if (minutes < 1) return '방금';
  if (minutes < MINUTES_PER_HOUR) return `${minutes}분 전`;
  if (minutes < MINUTES_PER_DAY) return `${Math.floor(minutes / MINUTES_PER_HOUR)}시간 전`;
  return `${Math.floor(minutes / MINUTES_PER_DAY)}일 전`;
}

export function tradeLine(sale: PublicSale): string {
  const seller: string = sale.seller ?? SOMEONE;
  const buyer: string = sale.buyer ?? SOMEONE;
  if (sale.you === 'seller') return `${buyer}님에게 판매`;
  if (sale.you === 'buyer') return `${seller}님에게 구매`;
  return `${seller}님이 ${buyer}님에게 판매`;
}

export function waitingCue(gold: number): string {
  return gold > 0 ? `경매장 보관 골드 ${gold}` : '';
}

export interface ShownItems {
  shown(item: LedgerItem): ItemInstance;
}

export function createShownItems(): ShownItems {
  const uids: Map<string, number> = new Map<string, number>();
  return {
    shown(item: LedgerItem): ItemInstance {
      const known: number | undefined = uids.get(item.id);
      const uid: number = known ?? -(uids.size + 1);
      if (known === undefined) uids.set(item.id, uid);
      return { uid, base: item.base, rarity: item.rarity, level: item.level, affixes: item.affixes, ledger: item.id };
    },
  };
}
