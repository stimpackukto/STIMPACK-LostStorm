import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadContent } from '../../sim/content/content.ts';
import type { Content } from '../../sim/content/types.ts';
import { armedLine } from './armed-line.ts';

const content: Content = loadContent();

void test('a laid starter is announced by its group and named by its item, in the bag or at the feet', (): void => {
  assert.deepEqual(armedLine(content, 'staff', 'driftwood_staff', 'bag'), { title: '지팡이 · 가방에 지급되었습니다', subtitle: '유목 지팡이' });
  assert.deepEqual(armedLine(content, 'staff', 'driftwood_staff', null), { title: '지팡이 · 지급되었습니다', subtitle: '유목 지팡이' });
  assert.deepEqual(armedLine(content, 'heavy', 'tempest_greatsword', 'ground'), { title: '중량 무기 · 발밑에 놓였습니다', subtitle: '폭풍 대검' });
});
