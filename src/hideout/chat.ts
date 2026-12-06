import type { FriendResult, NameResult, ReportResult } from '../backend/api.ts';
import { NAME_MESSAGES } from '../lobby/lobby-model.ts';
import type { LiveEvent } from '../backend/live.ts';
import type { ChatLine, ChatRefusal, WhisperDirection, WhisperRefusal } from '../backend/live-protocol.ts';
import type { PartyFrame } from '../party/party-protocol.ts';
import type { ChatCommand } from './chat-command.ts';
import { CHAT_COMMAND, nameKey } from './chat-command.ts';

export const CHAT = { keep: 120, names: 200 } as const;

export const CHAT_DAYS = {
  today: '오늘',
  yesterday: '어제',
  months: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
} as const;

export const CHAT_WORDS = {
  general: '전체',
  party: '파티',
  hint: '귓속말: /dm 이름, 답장: /r, 전체 채팅: /g.',
  help: '/dm name message whispers to one player. /r message answers the last whisper. /g goes back to General. /invite Wayfarer asks him along on a Descent. /invite name asks a player into your party, /p message speaks to it, /leave leaves it. The leader can /kick name and /lead name. In a whisper, put a name with spaces in quotes.',
  noWhispers: '아직 귓속말을 사용할 수 없습니다.',
  noReply: '아직 받은 귓속말이 없습니다.',
  noParty: '참여 중인 파티가 없습니다. /invite 이름으로 초대하세요.',
} as const;

export type NoteKind = 'plain' | 'name' | 'hint';

export type ChatScope = 'everyone' | 'hideout';

export type ChatTarget = { readonly kind: 'general' } | { readonly kind: 'party' } | { readonly kind: 'whisper'; readonly name: string };

export const GENERAL: ChatTarget = { kind: 'general' };

export const PARTY: ChatTarget = { kind: 'party' };

export type ChatEntry =
  | { readonly kind: 'line'; readonly key: string; readonly line: ChatLine; readonly own: boolean }
  | { readonly kind: 'whisper'; readonly key: string; readonly line: ChatLine; readonly dir: WhisperDirection; readonly with: string }
  | { readonly kind: 'party'; readonly key: string; readonly line: ChatLine; readonly own: boolean }
  | { readonly kind: 'note'; readonly key: string; readonly text: string; readonly note: NoteKind };

export interface ChatState {
  readonly entries: readonly ChatEntry[];
  readonly you: string | null;
  readonly me: string | null;
  readonly notes: number;
  readonly scope: ChatScope | null;
  readonly target: ChatTarget;
  readonly replyTo: string | null;
  readonly names: readonly string[];
  readonly party: boolean;
}

export const EMPTY_CHAT: ChatState = { entries: [], you: null, me: null, notes: 0, scope: null, target: GENERAL, replyTo: null, names: [], party: false };

export type ChatAction =
  | { readonly kind: 'none' }
  | { readonly kind: 'say'; readonly text: string }
  | { readonly kind: 'whisper'; readonly to: string; readonly text: string }
  | { readonly kind: 'party_say'; readonly text: string }
  | { readonly kind: 'wayfarer_invite' }
  | { readonly kind: 'party_invite'; readonly name: string }
  | { readonly kind: 'party_kick'; readonly name: string }
  | { readonly kind: 'party_lead'; readonly name: string }
  | { readonly kind: 'party_leave' };

export interface ChatStep {
  readonly state: ChatState;
  readonly action: ChatAction;
  readonly keepOpen: boolean;
}

const REFUSAL_TEXT: Readonly<Record<ChatRefusal, string>> = {
  slow_down: '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.',
  blocked: '메시지가 전송되지 않았습니다.',
  name_needed: '채팅하려면 이름을 정하세요.',
  bad_text: '메시지를 보낼 수 없습니다.',
};

const REPORT_TEXT: Readonly<Record<ReportResult, string>> = {
  reported: '신고가 접수되었습니다. 감사합니다.',
  gone: '해당 메시지가 사라졌습니다.',
  own: '본인이 보낸 메시지입니다.',
  slow: '신고 횟수가 너무 많습니다. 나중에 다시 시도하세요.',
  unsupported: '이곳에서는 신고 기능을 사용할 수 없습니다.',
  failed: '신고를 전송하지 못했습니다.',
};

export function refusalText(reason: ChatRefusal): string {
  return REFUSAL_TEXT[reason];
}

export function unsentText(reason: WhisperRefusal, to: string): string {
  switch (reason) {
    case 'no_such_player':
      return `${to}이라는 플레이어가 없습니다. 공백이 있는 이름은 따옴표로 감싸세요: /dm "Ash Walker" 안녕하세요`;
    case 'offline':
      return `${to}님은 접속 중이 아닙니다.`;
    case 'ignored':
      return `${to}님은 귓속말을 받지 않습니다.`;
    case 'self':
      return '본인입니다.';
    case 'slow_down':
      return '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.';
    case 'blocked':
      return '귓속말이 전송되지 않았습니다.';
    case 'bad_text':
      return '귓속말을 보낼 수 없습니다.';
    case 'name_needed':
      return '귓속말할 상대를 선택하세요.';
  }
  return '귓속말이 전송되지 않았습니다.';
}

export function reportText(result: ReportResult): string {
  return REPORT_TEXT[result];
}

export function friendText(result: FriendResult, name: string): string {
  switch (result.kind) {
    case 'ok':
      return result.state === 'friends' ? `${name}님과 친구가 되었습니다.` : `${name}님에게 친구 요청을 보냈습니다.`;
    case 'unsupported':
      return '이곳에서는 친구 기능을 사용할 수 없습니다.';
    case 'failed':
      return '요청을 보내지 못했습니다.';
    case 'refused':
      switch (result.reason) {
        case 'name_needed':
          return '먼저 이름을 선택하세요.';
        case 'own_name':
          return '본인입니다.';
        case 'no_such_character':
          return `${name}이라는 플레이어가 없습니다.`;
        case 'friend_limit':
          return '친구 목록이 가득 찼습니다.';
        case 'no_such_request':
          return `${name}님의 대기 중인 요청이 없습니다.`;
      }
  }
  return '요청을 보내지 못했습니다.';
}

export function renameText(result: NameResult): string {
  switch (result.kind) {
    case 'ok':
      return `이제 이름은 ${result.name}입니다. 메시지를 다시 보내세요.`;
    case 'invalid':
      return NAME_MESSAGES[result.reason];
    case 'limited':
      return NAME_MESSAGES.limited;
    case 'unauthorized':
    case 'refused':
    case 'retry':
      return NAME_MESSAGES.unavailable;
  }
  return NAME_MESSAGES.unavailable;
}

interface Day {
  readonly year: number;
  readonly month: number;
  readonly date: number;
}

function dayOf(ms: number): Day {
  const moment: Date = new Date(ms);
  return { year: moment.getFullYear(), month: moment.getMonth(), date: moment.getDate() };
}

function sameDay(left: Day, right: Day): boolean {
  return left.year === right.year && left.month === right.month && left.date === right.date;
}

function stampOf(at: string | null): number | null {
  if (at === null) return null;
  const parsed: number = Date.parse(at);
  return Number.isFinite(parsed) ? parsed : null;
}

export function dayLabel(at: number, now: number): string {
  const day: Day = dayOf(at);
  const today: Day = dayOf(now);
  if (sameDay(day, today)) return CHAT_DAYS.today;
  const before: Date = new Date(today.year, today.month, today.date - 1);
  if (sameDay(day, dayOf(before.getTime()))) return CHAT_DAYS.yesterday;
  const named: string = `${CHAT_DAYS.months[day.month] ?? ''} ${String(day.date)}일`;
  return day.year === today.year ? named : `${String(day.year)}년 ${named}`;
}

export function dayDivider(previous: string | null, at: string | null, now: number): string | null {
  const stamp: number | null = stampOf(at);
  if (stamp === null) return null;
  const earlier: number | null = stampOf(previous);
  if (earlier === null ? sameDay(dayOf(stamp), dayOf(now)) : sameDay(dayOf(stamp), dayOf(earlier))) return null;
  return dayLabel(stamp, now);
}

export function readers(state: ChatState): string {
  if (state.target.kind === 'whisper') return `본인과 ${state.target.name}님에게만 표시됩니다.`;
  if (state.target.kind === 'party') return '파티원에게만 표시됩니다.';
  return state.scope === 'hideout' ? '은신처의 모든 플레이어에게 표시됩니다.' : '접속 중인 모든 플레이어에게 표시됩니다.';
}

export function destination(aim: ChatTarget): string {
  switch (aim.kind) {
    case 'whisper':
      return `${aim.name}님에게`;
    case 'party':
      return `${CHAT_WORDS.party} 채팅`;
    case 'general':
      return `${CHAT_WORDS.general} 채팅`;
  }
  return `${CHAT_WORDS.general} 채팅`;
}

export function isResidentName(name: string, line: ChatLine | null, known: ReadonlySet<string>): boolean {
  return line?.resident === true || known.has(name.toLowerCase());
}

function isOwn(line: ChatLine, state: ChatState): boolean {
  if (line.own !== null) return line.own;
  return line.from !== null && (line.from === state.you || line.from === state.me);
}

function kept(entries: readonly ChatEntry[]): readonly ChatEntry[] {
  return entries.slice(-CHAT.keep);
}

export function withName(state: ChatState, name: string): ChatState {
  const key: string = nameKey(name);
  if (key === '') return state;
  const others: readonly string[] = state.names.filter((known: string): boolean => nameKey(known) !== key);
  return { ...state, names: [...others, name].slice(-CHAT.names) };
}

function withEntries(state: ChatState, fresh: readonly ChatEntry[]): ChatState {
  const known: ReadonlySet<string> = new Set<string>(state.entries.map((entry: ChatEntry): string => entry.key));
  const added: readonly ChatEntry[] = fresh.filter((entry: ChatEntry): boolean => !known.has(entry.key));
  if (added.length === 0) return state;
  let next: ChatState = { ...state, entries: kept([...state.entries, ...added]) };
  for (const entry of added) if (entry.kind !== 'note') next = withName(next, entry.kind === 'whisper' ? entry.with : entry.line.name);
  return next;
}

function withLines(state: ChatState, lines: readonly ChatLine[]): ChatState {
  return withEntries(
    state,
    lines.map((line: ChatLine): ChatEntry => ({ kind: 'line', key: `line-${String(line.id)}`, line, own: isOwn(line, state) })),
  );
}

export function addNote(state: ChatState, text: string, note: NoteKind = 'plain'): ChatState {
  const notes: number = state.notes + 1;
  return { ...state, notes, entries: kept([...state.entries, { kind: 'note', key: `note-${String(notes)}`, text, note }]) };
}

export function receive(state: ChatState, event: LiveEvent): ChatState {
  switch (event.type) {
    case 'welcome':
      return withLines({ ...state, me: event.you, scope: 'everyone' }, event.chat);
    case 'present':
      return event.chat === null ? state : withLines({ ...state, you: event.you, scope: state.scope ?? 'hideout' }, event.chat);
    case 'said':
      return withLines(state, [event.line]);
    case 'whisper': {
      const entry: ChatEntry = { kind: 'whisper', key: `whisper-${String(event.line.id)}`, line: event.line, dir: event.dir, with: event.with };
      const next: ChatState = withEntries(state, [entry]);
      return event.dir === 'from' && next !== state ? { ...next, replyTo: event.with } : next;
    }
    case 'unsent':
      return addNote(state, unsentText(event.reason, event.to), event.reason === 'name_needed' ? 'name' : 'plain');
    case 'refused':
      return addNote(state, refusalText(event.reason), event.reason === 'name_needed' ? 'name' : 'plain');
    case 'joined':
      return withName(state, event.player.name);
    case 'look':
      return event.name === null ? state : withName(state, event.name);
    case 'party':
      return partyReceive(state, event.frame);
    case 'gone':
      return state.party || state.target.kind === 'party' ? { ...state, party: false, target: state.target.kind === 'party' ? GENERAL : state.target } : state;
    case 'left':
    case 'moves':
    case 'friends':
    case 'trade':
    case 'copy':
    case 'voice':
    case 'away':
      return state;
  }
  return state;
}

function partyReceive(state: ChatState, frame: PartyFrame): ChatState {
  switch (frame.type) {
    case 'party_said':
      return withEntries(state, [{ kind: 'party', key: `party-${String(frame.line.id)}`, line: frame.line, own: isOwn(frame.line, state) }]);
    case 'party_state': {
      const party: boolean = frame.members.length > 0;
      if (party === state.party) return state;
      return { ...state, party, target: !party && state.target.kind === 'party' ? GENERAL : state.target };
    }
    case 'party_invited':
    case 'party_wayfarer':
    case 'party_wayfarer_pose':
    case 'party_note':
    case 'party_refused':
    case 'party_found':
      return state;
  }
  return state;
}

export function target(state: ChatState, next: ChatTarget): ChatState {
  switch (next.kind) {
    case 'general':
      return state.target.kind === 'general' ? state : { ...state, target: GENERAL };
    case 'party':
      return state.target.kind === 'party' ? state : { ...state, target: PARTY };
    case 'whisper':
      return withName({ ...state, target: next }, next.name);
  }
  return state;
}

function none(state: ChatState, keepOpen: boolean = false): ChatStep {
  return { state, action: { kind: 'none' }, keepOpen };
}

function toParty(state: ChatState, text: string | null): ChatStep {
  if (!state.party) return none(addNote(state, CHAT_WORDS.noParty));
  const aimed: ChatState = target(state, PARTY);
  return text === null ? none(aimed, true) : { state: aimed, action: { kind: 'party_say', text }, keepOpen: false };
}

function noNameText(typed: string): string {
  const word: string = typed.slice(CHAT_COMMAND.prefix.length);
  const whispers: boolean = CHAT_COMMAND.whisper.some((known: string): boolean => known === word);
  return whispers ? `플레이어 이름을 입력하세요: ${typed} 이름 메시지` : `플레이어 이름을 입력하세요: ${typed} 이름`;
}

function whisperTo(state: ChatState, name: string, text: string | null): ChatStep {
  if (state.scope !== 'everyone') return { state: addNote(state, CHAT_WORDS.noWhispers), action: { kind: 'none' }, keepOpen: false };
  const aimed: ChatState = target(state, { kind: 'whisper', name });
  return text === null ? { state: aimed, action: { kind: 'none' }, keepOpen: true } : { state: aimed, action: { kind: 'whisper', to: name, text }, keepOpen: false };
}

export function command(state: ChatState, parsed: ChatCommand): ChatStep {
  switch (parsed.kind) {
    case 'empty':
      return { state, action: { kind: 'none' }, keepOpen: false };
    case 'say':
      if (state.target.kind === 'whisper') return whisperTo(state, state.target.name, parsed.text);
      if (state.target.kind === 'party') return toParty(state, parsed.text);
      return { state, action: { kind: 'say', text: parsed.text }, keepOpen: false };
    case 'party':
      return toParty(state, parsed.text);
    case 'invite':
      if (parsed.name.toLowerCase() === 'wayfarer') return { state, action: { kind: 'wayfarer_invite' }, keepOpen: false };
      return { state, action: { kind: 'party_invite', name: parsed.name }, keepOpen: false };
    case 'kick':
      return { state, action: { kind: 'party_kick', name: parsed.name }, keepOpen: false };
    case 'lead':
      return { state, action: { kind: 'party_lead', name: parsed.name }, keepOpen: false };
    case 'leave':
      return state.party ? { state, action: { kind: 'party_leave' }, keepOpen: false } : none(addNote(state, CHAT_WORDS.noParty));
    case 'general': {
      const back: ChatState = target(state, GENERAL);
      return parsed.text === null ? { state: back, action: { kind: 'none' }, keepOpen: true } : { state: back, action: { kind: 'say', text: parsed.text }, keepOpen: false };
    }
    case 'whisper':
      return whisperTo(state, parsed.name, parsed.text);
    case 'reply':
      return state.replyTo === null ? { state: addNote(state, CHAT_WORDS.noReply), action: { kind: 'none' }, keepOpen: false } : whisperTo(state, state.replyTo, parsed.text);
    case 'help':
      return { state: addNote(state, CHAT_WORDS.help, 'hint'), action: { kind: 'none' }, keepOpen: false };
    case 'no_name':
      return { state: addNote(state, noNameText(parsed.command)), action: { kind: 'none' }, keepOpen: false };
    case 'unknown':
      return { state: addNote(state, `${parsed.command}은 지원하지 않는 명령어입니다. /dm 이름, /r, /g, /invite 이름 또는 /p를 사용하세요.`), action: { kind: 'none' }, keepOpen: false };
  }
  return { state, action: { kind: 'none' }, keepOpen: false };
}

export function speaker(entry: ChatEntry): string | null {
  switch (entry.kind) {
    case 'line':
      return entry.own ? null : entry.line.name;
    case 'whisper':
      return entry.with;
    case 'party':
      return entry.own ? null : entry.line.name;
    case 'note':
      return null;
  }
  return null;
}
