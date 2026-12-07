import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MyAuction, PublicSale, Sale } from '../backend/auction-api.ts';
import { agoLine, AUCTION_WATCH, choiceFilter, collectedLine, createShownItems, listedLine, listingSub, parseLevel, parsePrice, peekDue, pickLine, proceeds, refusalLine, saleLine, suggestionLine, termsLine, timeLeft, tradeLine, waitingCue } from './auction-model.ts';

const RULES = { minPrice: 5, maxPrice: 1000, maxListings: 10, cut: 0.1, lifeHours: 48, sellLevel: 3 };

void test('a price is whole gold inside the rules', (): void => {
  assert.equal(parsePrice(' 120 ', RULES), 120);
  assert.equal(parsePrice('4', RULES), null);
  assert.equal(parsePrice('1001', RULES), null);
  assert.equal(parsePrice('12.5', RULES), null);
  assert.equal(parsePrice('-3', null), null);
  assert.equal(parsePrice('', null), null);
  assert.equal(parsePrice('7', null), 7);
  assert.equal(parseLevel('0'), null);
  assert.equal(parseLevel('12'), 12);
});

void test('time left reads in hours and minutes and never goes below ending', (): void => {
  const now: number = Date.parse('2026-11-14T10:00:00.000Z');
  assert.equal(timeLeft('2026-11-16T10:00:00.000Z', now), '48시간 남음');
  assert.equal(timeLeft('2026-11-14T12:30:00.000Z', now), '2시간 30분 남음');
  assert.equal(timeLeft('2026-11-14T10:20:00.000Z', now), '20분 남음');
  assert.equal(timeLeft('2026-11-14T09:00:00.000Z', now), '종료 임박');
  assert.equal(listingSub({ listedAt: '2026-11-14T07:00:00.000Z', endsAt: null }, now), '등록: 3시간 전');
  assert.equal(listingSub({ listedAt: '2026-11-14T07:00:00.000Z', endsAt: '2026-11-14T12:30:00.000Z' }, now), '2시간 30분 남음');
});

void test('the terms and the proceeds follow the cut the server sends', (): void => {
  assert.equal(termsLine(RULES), '판매 금액의 10%가 수수료로 차감됩니다. 등록 기간은 48시간입니다.');
  assert.equal(termsLine({ ...RULES, cut: 0 }), '등록 기간은 48시간입니다.');
  assert.equal(termsLine({ ...RULES, lifeHours: null }), '판매 금액의 10%가 수수료로 차감됩니다. 판매되거나 취소될 때까지 등록이 유지됩니다.');
  assert.equal(termsLine({ ...RULES, cut: 0, lifeHours: null }), '판매되거나 취소될 때까지 등록이 유지됩니다.');
  assert.equal(proceeds(105, RULES), 95);
  assert.equal(proceeds(105, null), 105);
});

void test('refusals and picks read as short lines', (): void => {
  assert.equal(refusalLine('level_too_low', RULES).text, '판매하려면 레벨 3 이상이어야 합니다.');
  assert.equal(refusalLine('too_many_listings', RULES).text, '등록 한도 10개에 도달했습니다. 기존 상품을 취소하거나 판매될 때까지 기다리세요.');
  assert.equal(refusalLine('not_enough_gold', null).tone, 'refusal');
  assert.equal(pickLine('empty').tone, 'note');
  assert.deepEqual(pickLine('unverified'), { text: '장부에 기록되지 않은 아이템은 판매할 수 없습니다. 상점 구매품 및 일부 초기 또는 오프라인 획득품은 기록되지 않습니다.', tone: 'refusal' });
  assert.equal(collectedLine(0, 2).text, '수령 완료: 아이템 2개');
  assert.equal(collectedLine(0, 0).tone, 'note');
});

void test('a listed roll is drawn with a stable uid that no carried item can share', (): void => {
  const items = createShownItems();
  const roll = { id: 'itm_AAAAAAAAAAAAAAAAAAAAAA', base: 'rusted_blade', rarity: 'magic', level: 3, affixes: [] };
  const first = items.shown(roll);
  assert.ok(first.uid < 0);
  assert.equal(items.shown(roll).uid, first.uid);
  assert.notEqual(items.shown({ ...roll, id: 'itm_BBBBBBBBBBBBBBBBBBBBBB' }).uid, first.uid);
  assert.equal(first.ledger, roll.id);
});

void test('a closed sale says how it ended and whether its gold or item still waits', (): void => {
  const sold: Sale = { id: 'lst_DDDDDDDDDDDDDDDDDDDDDD', item: { id: 'itm_AAAAAAAAAAAAAAAAAAAAAA', base: 'rusted_blade', rarity: 'magic', level: 3, affixes: [] }, price: 340, cut: 34, proceeds: 306, outcome: 'sold', closedAt: '2026-11-14T12:00:00.000Z', collected: true };
  assert.equal(saleLine(sold), '판매가 340 · 수령액 306');
  assert.equal(saleLine({ ...sold, collected: false }), '판매가 340 · 306 수령 대기');
  assert.equal(saleLine({ ...sold, outcome: 'expired', collected: false }), '만료 · 수령 대기');
  assert.equal(saleLine({ ...sold, outcome: 'cancelled' }), '취소됨');
});

void test('each choice from a filter dropdown becomes the filter it names', (): void => {
  assert.deepEqual(choiceFilter('slot', 'chest'), { slot: 'chest' });
  assert.deepEqual(choiceFilter('slot', ''), { slot: null });
  assert.deepEqual(choiceFilter('slot', 'elbow'), { slot: null });
  assert.deepEqual(choiceFilter('rarity', 'rare'), { rarity: 'rare' });
  assert.deepEqual(choiceFilter('rarity', ''), { rarity: null });
  assert.deepEqual(choiceFilter('sort', 'newest'), { sort: 'newest' });
  assert.deepEqual(choiceFilter('sort', 'price'), { sort: 'price' });
  assert.deepEqual(choiceFilter('sort', 'bogus'), { sort: 'price' });
});

void test('a public sale says who sold to whom, and speaks to the reader on their own side', (): void => {
  const sale: PublicSale = { id: 'lst_BBBBBBBBBBBBBBBBBBBBBB', item: { id: 'itm_AAAAAAAAAAAAAAAAAAAAAA', base: 'rusted_blade', rarity: 'magic', level: 3, affixes: [] }, price: 250, seller: 'Grey Heron', buyer: 'Ash', soldAt: '2026-11-15T10:00:00.000Z', you: null };
  assert.equal(tradeLine(sale), 'Grey Heron님이 Ash님에게 판매');
  assert.equal(tradeLine({ ...sale, you: 'seller' }), 'Ash님에게 판매');
  assert.equal(tradeLine({ ...sale, you: 'buyer' }), 'Grey Heron님에게 구매');
  assert.equal(tradeLine({ ...sale, seller: null, buyer: null }), '알 수 없음님이 알 수 없음님에게 판매');
});

void test('a sale time reads as how long ago, in minutes, hours or days', (): void => {
  const now: number = Date.parse('2026-11-15T10:00:00.000Z');
  assert.equal(agoLine('2026-11-15T09:59:40.000Z', now), '방금');
  assert.equal(agoLine('2026-11-15T09:15:00.000Z', now), '45분 전');
  assert.equal(agoLine('2026-11-15T07:00:00.000Z', now), '3시간 전');
  assert.equal(agoLine('2026-11-12T10:00:00.000Z', now), '3일 전');
  assert.equal(agoLine('2026-11-15T10:05:00.000Z', now), '방금');
});

function mine(open: number): MyAuction {
  return { listings: Array.from({ length: open }, (_: unknown, index: number) => ({ id: `lst_${String(index).padStart(22, 'B')}`, item: { id: 'itm_AAAAAAAAAAAAAAAAAAAAAA', base: 'rusted_blade', rarity: 'magic', level: 3, affixes: [] }, price: 5, seller: null, listedAt: '2026-11-15T10:00:00.000Z', endsAt: '2026-11-17T10:00:00.000Z', yours: true })), waiting: { gold: 0, items: [] }, rules: RULES, entries: [] };
}

void test('the house is asked about waiting gold once, then again only while listings are open', (): void => {
  assert.equal(peekDue(null, 0, null), true);
  assert.equal(peekDue(0, AUCTION_WATCH.everyMs - 1, mine(1)), false);
  assert.equal(peekDue(0, AUCTION_WATCH.everyMs, mine(1)), true);
  assert.equal(peekDue(0, AUCTION_WATCH.everyMs * 10, mine(0)), false);
  assert.equal(peekDue(0, AUCTION_WATCH.everyMs, null), true);
  assert.equal(waitingCue(225), '경매장 보관 골드 225');
  assert.equal(waitingCue(0), '');
});

void test('the suggestion says where it came from and the count says how many of the allowed listings are open', (): void => {
  assert.equal(suggestionLine({ kind: 'similar', count: 4 }), '유사 상품 4개 기준 추천 가격');
  assert.equal(suggestionLine({ kind: 'similar', count: 1 }), '유사 상품 1개 기준 추천 가격');
  assert.equal(suggestionLine({ kind: 'default' }), '추천 가격: 유사 상품 기록 없음');
  assert.equal(listedLine(9, RULES), '등록 9 / 10개');
  assert.equal(listedLine(12, RULES), '등록 10 / 10개');
});
