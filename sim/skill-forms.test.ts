import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadContent } from './content/content.ts';
import type { Content } from './content/types.ts';
import type { SkillForms } from './skill-forms.ts';
import { formsText, skillForms } from './skill-forms.ts';

const content: Content = loadContent();

function lines(skill: string): string[] {
  return skillForms(content, skill).map((forms: SkillForms): string => `${forms.family ?? 'any'}: ${formsText(content, forms)}`);
}

void test('Cleave turns into the tree\'s forms with any weapon, into Quarrel with a crossbow and 마법 일격 with a staff', (): void => {
  assert.deepEqual(lines('cleave'), [
    'any: 회전 휩쓸기 또는 육중한 휩쓸기 → 물레바퀴 또는 불꽃바퀴',
    'crossbow: 석궁 화살 → 부채꼴 석궁 화살 또는 중량 석궁 화살',
    'staff: 마법 일격',
  ]);
});

void test('a family is listed only where its forms differ from what any weapon gives', (): void => {
  assert.deepEqual(lines('storm_bolt'), ['any: 폭풍 창 또는 두 번 울리는 화살']);
  assert.deepEqual(lines('thunderhead'), ['any: 천둥 도약']);
  assert.deepEqual(lines('fire_burst'), []);
});
