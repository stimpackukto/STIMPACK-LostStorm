import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reducedLine } from './xp-note.ts';

void test('a reduced gain is named plainly by the side it falls on, and a full gain says nothing', (): void => {
  assert.equal(reducedLine({ side: 'below', share: 0.2 }), '경험치 감소: 현재 지역 레벨이 캐릭터보다 너무 낮습니다.');
  assert.equal(reducedLine({ side: 'above', share: 0.1 }), '경험치 감소: 현재 지역 레벨이 캐릭터보다 너무 높습니다.');
  assert.equal(reducedLine(null), null);
});
