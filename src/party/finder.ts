import type { PartyState } from './party-model.ts';
import { inParty, leads } from './party-model.ts';
import type { PartyListing } from './party-protocol.ts';
import { PARTY_LIMITS } from './party-protocol.ts';

export const FINDER = {
  refreshMs: 8000,
  title: '파티 목록',
  list: '내 파티 공개',
  listed: '공개 중',
  unlisted: '비공개',
  stop: '공개 중단',
  join: '참여',
  empty: '공개 파티가 없습니다. 다른 플레이어가 참여할 수 있도록 내 파티를 공개하세요.',
  emptyListed: '다른 공개 파티는 없습니다. 내 파티는 공개 중입니다.',
  emptyQuiet: '현재 공개 파티가 없습니다.',
} as const;

export type SelfRow = 'none' | 'list' | 'stop';

export function selfRow(state: PartyState): SelfRow {
  if (inParty(state) && !leads(state)) return 'none';
  if (state.open) return 'stop';
  return state.members.length < PARTY_LIMITS.size ? 'list' : 'none';
}

export function emptyText(row: SelfRow): string {
  switch (row) {
    case 'list':
      return FINDER.empty;
    case 'stop':
      return FINDER.emptyListed;
    case 'none':
      return FINDER.emptyQuiet;
  }
  return FINDER.emptyQuiet;
}

export function dueFind(expanded: boolean, askedAt: number | null, now: number): boolean {
  return expanded && (askedAt === null || now - askedAt >= FINDER.refreshMs);
}

export function summaryText(listings: readonly PartyListing[]): string {
  return listings.length === 0 ? '' : `공개 파티 ${String(listings.length)}개`;
}

export function placeText(listing: PartyListing, zoneName: (zone: string) => string | null): string {
  const level: string = listing.level === null ? '' : `레벨 ${String(listing.level)}`;
  const zone: string = listing.zone === null ? '' : (zoneName(listing.zone) ?? '');
  return [level, zone].filter((part: string): boolean => part !== '').join(' · ');
}

export function sizeText(listing: PartyListing): string {
  return `${String(listing.size)}/${String(PARTY_LIMITS.size)}`;
}
