import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { BlocksState } from './blocks.ts';
import { blockSettled, blocksFetched, blockText, isBlocked, NO_BLOCKS } from './blocks.ts';

void test('the block list from the server is matched without case or spacing', (): void => {
  const state: BlocksState = blocksFetched(NO_BLOCKS, { kind: 'ok', names: ['Ash Walker'] });
  assert.equal(state.loaded, true);
  assert.equal(isBlocked(state, 'ash walker'), true);
  assert.equal(isBlocked(state, ' AshWalker '), true);
  assert.equal(isBlocked(state, 'Bright Reed'), false);
});

void test('a failed fetch keeps what was known, and an old server turns blocking off', (): void => {
  const known: BlocksState = blocksFetched(NO_BLOCKS, { kind: 'ok', names: ['Ash'] });
  assert.equal(blocksFetched(known, { kind: 'failed' }), known);
  const old: BlocksState = blocksFetched(known, { kind: 'unsupported' });
  assert.equal(old.available, false);
  assert.equal(isBlocked(old, 'Ash'), false);
});

void test('a block or unblock the server confirmed changes the list, and a refusal changes nothing', (): void => {
  const blocked: BlocksState = blockSettled(NO_BLOCKS, 'Ash', { kind: 'ok', blocked: true });
  assert.equal(isBlocked(blocked, 'ash'), true);
  assert.equal(isBlocked(blockSettled(blocked, 'Ash', { kind: 'ok', blocked: false }), 'ash'), false);
  assert.equal(blockSettled(blocked, 'Bo', { kind: 'refused', reason: 'own_name' }), blocked);
  assert.equal(blockSettled(blocked, 'Bo', { kind: 'failed' }), blocked);
  assert.equal(blockSettled(blocked, 'Bo', { kind: 'unsupported' }).available, false);
});

void test('every block answer that is not a success says why', (): void => {
  assert.equal(blockText({ kind: 'ok', blocked: true }, 'Ash', true), null);
  assert.equal(blockText({ kind: 'failed' }, 'Ash', true), 'Ash 님을 차단하지 못했습니다.');
  assert.equal(blockText({ kind: 'failed' }, 'Ash', false), 'Ash 님의 차단을 해제하지 못했습니다.');
  assert.equal(blockText({ kind: 'refused', reason: 'block_limit' }, 'Ash', true), '차단 목록이 가득 찼습니다.');
  assert.equal(blockText({ kind: 'refused', reason: 'own_name' }, 'Ash', true), '자신의 캐릭터입니다.');
  assert.equal(blockText({ kind: 'refused', reason: 'no_such_character' }, 'Ash', true), 'Ash 님을 찾을 수 없습니다.');
  assert.equal(blockText({ kind: 'unsupported' }, 'Ash', true), '이곳에서는 차단 기능을 사용할 수 없습니다.');
});
