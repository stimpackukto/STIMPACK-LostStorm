import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ChatLine } from '../backend/live-protocol.ts';
import type { ChatEntry, ChatState, ChatStep } from './chat.ts';
import { addNote, CHAT, CHAT_WORDS, command, dayDivider, dayLabel, destination, EMPTY_CHAT, friendText, GENERAL, readers, receive, renameText, reportText, speaker, target, unsentText } from './chat.ts';
import { parseChat } from './chat-command.ts';

function line(id: number, from: string | null, name: string, text: string, own: boolean | null = null): ChatLine {
  return { id, from, name, text, at: '2026-11-14T10:00:00.000Z', own };
}

function texts(state: ChatState): string[] {
  return state.entries.map((entry: ChatEntry): string => {
    switch (entry.kind) {
      case 'line':
        return `${entry.line.name}: ${entry.line.text}`;
      case 'whisper':
        return `${entry.dir === 'from' ? 'From' : 'To'} ${entry.with}: ${entry.line.text}`;
      case 'party':
        return `Party ${entry.line.name}: ${entry.line.text}`;
      case 'note':
        return `(${entry.text})`;
    }
    return '';
  });
}

const EVERYONE: ChatState = receive(EMPTY_CHAT, { type: 'welcome', you: 'c1', chat: [] });

function typed(state: ChatState, raw: string): ChatStep {
  return command(state, parseChat(raw, state.names));
}

void test('the history from the welcome and each said line are shown once, oldest first', (): void => {
  let state: ChatState = receive(EMPTY_CHAT, { type: 'present', you: 'me', players: [], chat: [line(1, 'a', 'Ash', 'hello'), line(2, 'me', 'Wren', 'hi')] });
  state = receive(state, { type: 'said', line: line(3, 'a', 'Ash', 'welcome') });
  state = receive(state, { type: 'said', line: line(3, 'a', 'Ash', 'welcome') });
  state = receive(state, { type: 'present', you: 'me2', players: [], chat: [line(2, 'me', 'Wren', 'hi'), line(3, 'a', 'Ash', 'welcome')] });
  assert.deepEqual(texts(state), ['Ash: hello', 'Wren: hi', 'Ash: welcome']);
  const own: ChatEntry | undefined = state.entries[1];
  assert.equal(own?.kind === 'line' && own.own, true);
  assert.equal(speaker(own ?? state.entries[0] ?? { kind: 'note', key: 'x', text: '', note: 'plain' }), null);
  assert.equal(speaker(state.entries[0] ?? { kind: 'note', key: 'x', text: '', note: 'plain' }), 'Ash');
});

void test('a server without chat sends no history and the chat stays empty', (): void => {
  const state: ChatState = receive(EMPTY_CHAT, { type: 'present', you: 'me', players: [], chat: null });
  assert.deepEqual(state, EMPTY_CHAT);
  assert.equal(receive(state, { type: 'gone' }), state);
  assert.equal(receive(state, { type: 'away' }), state);
});

void test('a server with chat everywhere makes General everyone online, and an older one only the Hideout', (): void => {
  assert.equal(EVERYONE.scope, 'everyone');
  assert.equal(readers(EVERYONE), '접속 중인 모든 플레이어에게 표시됩니다.');
  const hideout: ChatState = receive(EMPTY_CHAT, { type: 'present', you: 'me', players: [], chat: [] });
  assert.equal(hideout.scope, 'hideout');
  assert.equal(readers(hideout), '은신처의 모든 플레이어에게 표시됩니다.');
  assert.equal(receive(EVERYONE, { type: 'present', you: 'h1', players: [], chat: [] }).scope, 'everyone');
  assert.equal(destination(GENERAL), '전체 채팅');
});

void test('the welcome history marks own lines by the server flag, or by handle on an older server', (): void => {
  const state: ChatState = receive(EMPTY_CHAT, { type: 'welcome', you: 'c1', chat: [line(1, null, 'Wren', 'mine', true), line(2, null, 'Ash', 'theirs', false), line(3, 'c1', 'Wren', 'by handle')] });
  assert.deepEqual(
    state.entries.map((entry: ChatEntry): boolean => entry.kind === 'line' && entry.own),
    [true, false, true],
  );
});

void test('a refusal becomes a dimmed note, and name_needed offers the name field', (): void => {
  let state: ChatState = receive(EMPTY_CHAT, { type: 'refused', reason: 'slow_down' });
  state = receive(state, { type: 'refused', reason: 'name_needed' });
  assert.deepEqual(
    state.entries.map((entry: ChatEntry): string => (entry.kind === 'note' ? `${entry.note}:${entry.text}` : '')),
    ['plain:요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.', 'name:채팅하려면 이름을 정하세요.'],
  );
});

void test('only the last lines are kept', (): void => {
  let state: ChatState = EMPTY_CHAT;
  for (let id: number = 1; id <= CHAT.keep + 10; id += 1) state = receive(state, { type: 'said', line: line(id, 'a', 'Ash', `line ${id}`) });
  state = addNote(state, 'a note');
  assert.equal(state.entries.length, CHAT.keep);
  assert.deepEqual(texts(state).slice(-2), [`Ash: line ${CHAT.keep + 10}`, '(a note)']);
});

function local(month: number, date: number, hour: number, year: number = 2026): number {
  return new Date(year, month - 1, date, hour).getTime();
}

function stamp(month: number, date: number, hour: number, year: number = 2026): string {
  return new Date(local(month, date, hour, year)).toISOString();
}

void test('a day is named Today, Yesterday, or by its date, with the year only when it is another year', (): void => {
  const now: number = local(11, 15, 12);
  assert.equal(dayLabel(local(11, 15, 0), now), '오늘');
  assert.equal(dayLabel(local(11, 14, 23), now), '어제');
  assert.equal(dayLabel(local(11, 13, 12), now), '11월 13일');
  assert.equal(dayLabel(local(12, 31, 12, 2025), now), '2025년 12월 31일');
  assert.equal(dayLabel(local(2, 28, 12), local(3, 1, 12)), '어제');
  assert.equal(dayLabel(local(12, 31, 12, 2025), local(1, 1, 12)), '어제');
});

void test('a divider is drawn where the day changes, and before the first line unless it is from today', (): void => {
  const now: number = local(11, 15, 12);
  assert.equal(dayDivider(null, stamp(11, 15, 9), now), null);
  assert.equal(dayDivider(null, stamp(11, 14, 9), now), '어제');
  assert.equal(dayDivider(stamp(11, 14, 9), stamp(11, 14, 23), now), null);
  assert.equal(dayDivider(stamp(11, 14, 23), stamp(11, 15, 1), now), '오늘');
  assert.equal(dayDivider(stamp(11, 10, 9), stamp(11, 11, 9), now), '11월 11일');
  assert.equal(dayDivider(stamp(11, 14, 9), null, now), null);
  assert.equal(dayDivider('not a time', stamp(11, 14, 9), now), '어제');
});

void test('a welcome older than the panel keeps every line, then lines on a reconnect and in the Hideout are added once', (): void => {
  const old: readonly ChatLine[] = Array.from({ length: 50 }, (_: unknown, index: number): ChatLine => ({ ...line(index + 1, 'a', 'Ash', `old ${String(index)}`), at: stamp(11, 14, 9) }));
  let state: ChatState = receive(EMPTY_CHAT, { type: 'welcome', you: 'p1', chat: old });
  assert.equal(state.entries.length, 50);
  state = receive(state, { type: 'said', line: line(51, 'a', 'Ash', 'new') });
  state = receive(state, { type: 'welcome', you: 'p1', chat: [...old, line(51, 'a', 'Ash', 'new'), line(52, 'a', 'Ash', 'while away')] });
  state = receive(state, { type: 'present', you: 'h1', players: [], chat: [...old, line(51, 'a', 'Ash', 'new'), line(52, 'a', 'Ash', 'while away')] });
  assert.equal(state.entries.length, 52);
  assert.deepEqual(texts(state).slice(-2), ['Ash: new', 'Ash: while away']);
});

void test('every report and friend answer has words for the player', (): void => {
  assert.equal(reportText('reported'), '신고가 접수되었습니다. 감사합니다.');
  assert.equal(reportText('unsupported'), '이곳에서는 신고 기능을 사용할 수 없습니다.');
  assert.equal(friendText({ kind: 'ok', state: 'requested' }, 'Ash'), 'Ash님에게 친구 요청을 보냈습니다.');
  assert.equal(friendText({ kind: 'ok', state: 'friends' }, 'Ash'), 'Ash님과 친구가 되었습니다.');
  assert.equal(friendText({ kind: 'refused', reason: 'no_such_character' }, 'Ash'), 'Ash이라는 플레이어가 없습니다.');
  assert.equal(friendText({ kind: 'unsupported' }, 'Ash'), '이곳에서는 친구 기능을 사용할 수 없습니다.');
  assert.equal(renameText({ kind: 'ok', name: 'Wren' }), '이제 이름은 Wren입니다. 메시지를 다시 보내세요.');
  assert.equal(renameText({ kind: 'invalid', reason: 'name_taken' }), '이미 사용 중인 이름입니다.');
  assert.equal(renameText({ kind: 'retry', afterMs: null }), '순위표에 연결할 수 없습니다. 잠시 후 다시 시도하세요.');
});

void test('a whisper in and out is shown with its direction, and one from someone sets who /r answers', (): void => {
  let state: ChatState = receive(EVERYONE, { type: 'whisper', dir: 'to', with: 'Bo Reed', line: line(7, 'c1', 'Wren', 'psst', true) });
  assert.equal(state.replyTo, null);
  state = receive(state, { type: 'whisper', dir: 'from', with: 'Ash', line: line(8, 'c2', 'Ash', 'hi', false) });
  state = receive(state, { type: 'whisper', dir: 'from', with: 'Ash', line: line(8, 'c2', 'Ash', 'hi', false) });
  assert.deepEqual(texts(state), ['To Bo Reed: psst', 'From Ash: hi']);
  assert.equal(state.replyTo, 'Ash');
  assert.equal(speaker(state.entries[1] ?? { kind: 'note', key: 'x', text: '', note: 'plain' }), 'Ash');
  assert.deepEqual(state.names, ['Bo Reed', 'Ash']);
});

void test('every reason a whisper was not sent has a plain line', (): void => {
  assert.equal(unsentText('no_such_player', 'Cold'), 'Cold이라는 플레이어가 없습니다. 공백이 있는 이름은 따옴표로 감싸세요: /dm "Ash Walker" 안녕하세요');
  assert.equal(unsentText('offline', 'Bo Reed'), 'Bo Reed님은 접속 중이 아닙니다.');
  assert.equal(unsentText('ignored', 'Bo Reed'), 'Bo Reed님은 귓속말을 받지 않습니다.');
  assert.equal(unsentText('self', 'Wren'), '본인입니다.');
  assert.equal(unsentText('slow_down', 'Bo'), '요청이 너무 빠릅니다. 잠시 후 다시 시도하세요.');
  const state: ChatState = receive(EVERYONE, { type: 'unsent', reason: 'name_needed', to: 'Bo' });
  assert.deepEqual(
    state.entries.map((entry: ChatEntry): string => (entry.kind === 'note' ? `${entry.note}:${entry.text}` : '')),
    ['name:귓속말할 상대를 선택하세요.'],
  );
});

void test('/dm name message whispers and keeps talking to that player until /g', (): void => {
  let step: ChatStep = typed(EVERYONE, '/dm Bo hello');
  assert.deepEqual(step.action, { kind: 'whisper', to: 'Bo', text: 'hello' });
  assert.deepEqual(step.state.target, { kind: 'whisper', name: 'Bo' });
  assert.equal(readers(step.state), '본인과 Bo님에게만 표시됩니다.');
  assert.equal(destination(step.state.target), 'Bo님에게');
  step = typed(step.state, 'still you?');
  assert.deepEqual(step.action, { kind: 'whisper', to: 'Bo', text: 'still you?' });
  step = typed(step.state, '/g');
  assert.deepEqual(step.action, { kind: 'none' });
  assert.equal(step.keepOpen, true);
  assert.deepEqual(step.state.target, GENERAL);
  step = typed(step.state, 'hello all');
  assert.deepEqual(step.action, { kind: 'say', text: 'hello all' });
});

void test('/dm name alone switches the channel and keeps the input open; /g message says it in General', (): void => {
  const step: ChatStep = typed(EVERYONE, '/w Ash');
  assert.deepEqual(step.action, { kind: 'none' });
  assert.equal(step.keepOpen, true);
  assert.deepEqual(step.state.target, { kind: 'whisper', name: 'Ash' });
  const back: ChatStep = typed(step.state, '/g hi all');
  assert.deepEqual(back.action, { kind: 'say', text: 'hi all' });
  assert.deepEqual(back.state.target, GENERAL);
});

void test('a name seen in chat is matched whole even with spaces', (): void => {
  const state: ChatState = receive(EVERYONE, { type: 'said', line: line(3, 'c2', 'Bo Reed', 'hey', false) });
  assert.deepEqual(typed(state, '/dm bo reed are you there').action, { kind: 'whisper', to: 'Bo Reed', text: 'are you there' });
});

void test('/r answers the last whisper, or says no one has whispered', (): void => {
  const none: ChatStep = typed(EVERYONE, '/r hi');
  assert.deepEqual(none.action, { kind: 'none' });
  assert.deepEqual(texts(none.state), [`(${CHAT_WORDS.noReply})`]);
  const heard: ChatState = receive(EVERYONE, { type: 'whisper', dir: 'from', with: 'Ash', line: line(8, 'c2', 'Ash', 'hi', false) });
  const answered: ChatStep = typed(heard, '/r on my way');
  assert.deepEqual(answered.action, { kind: 'whisper', to: 'Ash', text: 'on my way' });
  assert.deepEqual(answered.state.target, { kind: 'whisper', name: 'Ash' });
});

void test('an unknown command, a whisper with no name and /help add a line and send nothing', (): void => {
  const unknown: ChatStep = typed(EVERYONE, '/dance');
  assert.deepEqual(unknown.action, { kind: 'none' });
  assert.deepEqual(texts(unknown.state), ['(/dance은 지원하지 않는 명령어입니다. /dm 이름, /r, /g, /invite 이름 또는 /p를 사용하세요.)']);
  const nameless: ChatStep = typed(EVERYONE, '/dm');
  assert.deepEqual(texts(nameless.state), ['(플레이어 이름을 입력하세요: /dm 이름 메시지)']);
  const help: ChatStep = typed(EVERYONE, '/help');
  assert.equal(help.state.entries[0]?.kind === 'note' ? help.state.entries[0].note : '', 'hint');
});

void test('on a server without whispers a whisper says so and General stays the channel', (): void => {
  const hideout: ChatState = receive(EMPTY_CHAT, { type: 'present', you: 'me', players: [], chat: [] });
  const step: ChatStep = typed(hideout, '/dm Bo hi');
  assert.deepEqual(step.action, { kind: 'none' });
  assert.deepEqual(step.state.target, GENERAL);
  assert.deepEqual(texts(step.state), [`(${CHAT_WORDS.noWhispers})`]);
});

void test('choosing Message on a name aims the chat at that player and General puts it back', (): void => {
  const aimed: ChatState = target(EVERYONE, { kind: 'whisper', name: 'Cy' });
  assert.equal(destination(aimed.target), 'Cy님에게');
  assert.deepEqual(aimed.names, ['Cy']);
  assert.deepEqual(target(aimed, GENERAL).target, GENERAL);
  assert.equal(target(EVERYONE, GENERAL), EVERYONE);
});

void test('players who enter or are renamed in the Hideout become names the parser knows', (): void => {
  let state: ChatState = receive(EVERYONE, { type: 'joined', player: { id: 'h2', name: 'Grim Hollow', username: null, hero: null, worn: {}, x: 0, z: 0, facing: 0 } });
  state = receive(state, { type: 'look', id: 'h2', name: 'Grim Vale', hero: null, worn: {} });
  assert.deepEqual(state.names, ['Grim Hollow', 'Grim Vale']);
  assert.deepEqual(typed(state, '/dm grim vale hello').action, { kind: 'whisper', to: 'Grim Vale', text: 'hello' });
});
