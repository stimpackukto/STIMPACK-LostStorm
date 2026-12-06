import type { PartyFrame, PartyListing, PartyMember, PartyNoteKind, PartyRefusal } from './party-protocol.ts';
import { PARTY_LIMITS } from './party-protocol.ts';

export const PARTY_MODEL = {
  someone: '상대방',
} as const;

export interface PartyInvite {
  readonly id: number;
  readonly from: string;
  readonly level: number | null;
  readonly expiresAt: number;
}

export interface PartyState {
  readonly members: readonly PartyMember[];
  readonly invites: readonly PartyInvite[];
  readonly open: boolean;
  readonly found: readonly PartyListing[];
}

export const NO_PARTY: PartyState = { members: [], invites: [], open: false, found: [] };

export type PartyStanding = 'ready' | 'unsupported' | 'member' | 'not_leader' | 'full';

export interface PartyStep {
  readonly state: PartyState;
  readonly note: string | null;
}

function nameKey(name: string): string {
  return name.toLowerCase().replaceAll(/\s+/g, '');
}

export function selfOf(state: PartyState): PartyMember | null {
  return state.members.find((member: PartyMember): boolean => member.you) ?? null;
}

export function othersOf(state: PartyState): readonly PartyMember[] {
  return state.members.filter((member: PartyMember): boolean => !member.you);
}

export function inParty(state: PartyState): boolean {
  return state.members.length > 0;
}

export function leads(state: PartyState): boolean {
  return selfOf(state)?.leader === true;
}

export function memberNamed(state: PartyState, name: string): PartyMember | null {
  const key: string = nameKey(name);
  return state.members.find((member: PartyMember): boolean => nameKey(member.name) === key) ?? null;
}

export function partyStanding(state: PartyState, available: boolean, name: string): PartyStanding {
  if (!available) return 'unsupported';
  if (memberNamed(state, name) !== null) return 'member';
  if (!inParty(state)) return 'ready';
  if (!leads(state)) return 'not_leader';
  return state.members.length >= PARTY_LIMITS.size ? 'full' : 'ready';
}

function isSelf(state: PartyState, name: string): boolean {
  const self: PartyMember | null = selfOf(state);
  return self !== null && nameKey(self.name) === nameKey(name);
}

export function noteText(state: PartyState, kind: PartyNoteKind, name: string): string {
  const self: boolean = isSelf(state, name);
  switch (kind) {
    case 'invited':
      return `${name}님에게 파티 초대를 보냈습니다.`;
    case 'joined':
      return self ? '파티에 참여했습니다.' : `${name}님이 파티에 참여했습니다.`;
    case 'left':
      return `${name}님이 파티에서 나갔습니다.`;
    case 'kicked':
      return self || !inParty(state) ? '파티에서 추방되었습니다.' : `${name}님이 파티에서 추방되었습니다.`;
    case 'lead':
      return self ? '이제 파티장입니다.' : `${name}님이 파티장이 되었습니다.`;
    case 'declined':
      return `${name}님이 파티 초대를 거절했습니다.`;
    case 'expired':
      return `${name}님에게 보낸 파티 초대가 만료되었습니다.`;
    case 'disbanded':
      return name === '' ? '파티가 해산되었습니다.' : `${name}님이 나가 파티가 해산되었습니다.`;
  }
  return `${name}님이 파티를 변경했습니다.`;
}

export function refusalText(reason: PartyRefusal, name: string | null): string {
  const who: string = name ?? PARTY_MODEL.someone;
  switch (reason) {
    case 'unsupported':
      return name === null ? '이곳에서는 파티를 이용할 수 없습니다.' : `${name}님은 아직 파티에 참여할 수 없습니다.`;
    case 'no_such_player':
      return `${who}이라는 플레이어가 없습니다.`;
    case 'offline':
      return `${who}님은 접속 중이 아닙니다.`;
    case 'self':
      return '본인입니다.';
    case 'in_party':
      return name === null ? '이미 파티에 참여하고 있습니다.' : `${name}님은 이미 파티에 참여하고 있습니다.`;
    case 'full':
      return '파티 인원이 가득 찼습니다.';
    case 'not_leader':
      return '파티장만 할 수 있습니다.';
    case 'not_in_party':
      return name === null ? '참여 중인 파티가 없습니다.' : `${name}님은 같은 파티에 있지 않습니다.`;
    case 'ignored':
      return `${who}님은 초대를 받지 않습니다.`;
    case 'slow_down':
      return '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.';
    case 'expired':
      return '초대가 만료되었습니다.';
    case 'bad_text':
      return '메시지를 보낼 수 없습니다.';
    case 'name_needed':
      return '먼저 이름을 선택하세요.';
    case 'blocked':
      return '메시지가 전송되지 않았습니다.';
    case 'pending':
      return `${who}님에게 이미 초대를 보냈습니다.`;
    case 'closed':
      return name === null ? '해당 파티는 더 이상 공개 상태가 아닙니다.' : `${name}님의 파티는 더 이상 공개 상태가 아닙니다.`;
  }
  return '요청을 처리하지 못했습니다.';
}

export function invitedText(invite: PartyInvite): string {
  return invite.level === null ? `${invite.from}님이 파티에 초대했습니다.` : `${invite.from}님(레벨 ${String(invite.level)})이 파티에 초대했습니다.`;
}

function withInvite(state: PartyState, invite: PartyInvite): PartyState {
  const others: readonly PartyInvite[] = state.invites.filter((held: PartyInvite): boolean => held.id !== invite.id && nameKey(held.from) !== nameKey(invite.from));
  return { ...state, invites: [...others, invite].slice(-PARTY_LIMITS.invites) };
}

function notOurs(found: readonly PartyListing[], members: readonly PartyMember[]): readonly PartyListing[] {
  const ours: ReadonlySet<string> = new Set<string>(members.map((member: PartyMember): string => nameKey(member.name)));
  const kept: readonly PartyListing[] = found.filter((listing: PartyListing): boolean => !ours.has(nameKey(listing.name)));
  return kept.length === found.length ? found : kept;
}

function withoutListing(state: PartyState, reason: PartyRefusal, name: string | null): PartyState {
  if (name === null || (reason !== 'closed' && reason !== 'full')) return state;
  const found: readonly PartyListing[] = state.found.filter((listing: PartyListing): boolean => listing.name !== name);
  return found.length === state.found.length ? state : { ...state, found };
}

export function partyStep(state: PartyState, frame: PartyFrame): PartyStep {
  switch (frame.type) {
    case 'party_state':
      return { state: frame.members.length > 0 ? { ...state, members: frame.members, invites: [], open: frame.open, found: notOurs(state.found, frame.members) } : { ...state, members: [], open: frame.open }, note: null };
    case 'party_found':
      return { state: { ...state, found: notOurs(frame.parties, state.members) }, note: null };
    case 'party_invited':
      return { state: withInvite(state, { id: frame.id, from: frame.from, level: frame.level, expiresAt: frame.expiresAt }), note: null };
    case 'party_note':
      return { state, note: noteText(state, frame.kind, frame.name) };
    case 'party_refused':
      return { state: withoutListing(state, frame.reason, frame.name), note: refusalText(frame.reason, frame.name) };
    case 'party_wayfarer': {
      const notes = {
        reserved: '여행자가 합류합니다. 2분 이내에 하강 테이블에서 층을 선택하세요.',
        home: '여행자가 은신처에 있습니다.',
        left: '여행자가 나머지 파티원들과 함께 있습니다.',
        busy: '여행자는 이미 다른 파티와 이동 중입니다.',
        absent: '둘 다 은신처에 있을 때 여행자를 초대하세요.',
      };
      return { state, note: notes[frame.state] };
    }
    case 'party_wayfarer_pose':
    case 'party_said':
      return { state, note: null };
  }
  return { state, note: null };
}

export function answered(state: PartyState, id: number): PartyState {
  const invites: readonly PartyInvite[] = state.invites.filter((invite: PartyInvite): boolean => invite.id !== id);
  return invites.length === state.invites.length ? state : { ...state, invites };
}

export function expireInvites(state: PartyState, now: number): PartyState {
  const invites: readonly PartyInvite[] = state.invites.filter((invite: PartyInvite): boolean => invite.expiresAt > now);
  return invites.length === state.invites.length ? state : { ...state, invites };
}

export function firstInvite(state: PartyState): PartyInvite | null {
  return state.invites[0] ?? null;
}
