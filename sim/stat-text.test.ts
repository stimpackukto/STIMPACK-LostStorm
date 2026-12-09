import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadContent } from './content/content.ts';
import type { Content } from './content/types.ts';
import { describeExactMod, describeMod, describeSkillMod, isRatio, roundStat, statLabel } from './stat-text.ts';

void test('flat mods read as signed numbers with the stat label', (): void => {
  assert.equal(describeMod({ stat: 'maxLife', op: 'add', value: 30 }), '+30 최대 생명력');
  assert.equal(describeMod({ stat: 'lifeRegen', op: 'add', value: 1.5 }), '+1.5 초당 생명력 재생');
});

void test('ratio stats and percent mods read as percentages', (): void => {
  assert.equal(describeMod({ stat: 'moveSpeed', op: 'percent', value: 0.1 }), '+10% 이동 속도');
  assert.equal(describeMod({ stat: 'critChance', op: 'add', value: 0.04 }), '+4% 치명타 확률');
  assert.equal(describeMod({ stat: 'attackSpeed', op: 'add', value: -0.15 }), '−15% 공격 속도');
});

void test('rounding follows the stat kind', (): void => {
  assert.equal(roundStat('maxLife', 'add', 12.6), 13);
  assert.equal(roundStat('manaRegen', 'add', 1.26), 1.3);
  assert.equal(roundStat('critChance', 'add', 0.0456), 0.05);
  assert.equal(roundStat('moveSpeed', 'percent', 0.0449), 0.04);
  assert.ok(isRatio('goldFind', 'add'));
  assert.ok(!isRatio('armour', 'add'));
  assert.equal(statLabel('armour'), '방어력');
});

void test('a skill mod reads as a signed amount, the field and the skill or group it changes', (): void => {
  const content: Content = loadContent();
  assert.equal(describeSkillMod(content, { target: { type: 'group', group: 'lightning' }, field: 'damagePercent', value: 0.3 }), '+30% 피해량 (번개 스킬)');
  assert.equal(describeSkillMod(content, { target: { type: 'skill', skill: 'forkline' }, field: 'chains', value: 1 }), '+1 연쇄 횟수 (연쇄 번개)');
  assert.equal(describeSkillMod(content, { target: { type: 'skill', skill: 'held_breath' }, field: 'cooldownPercent', value: -0.3 }), '-30% 재사용 대기시간 (멈춘 숨결)');
  assert.equal(describeSkillMod(content, { target: { type: 'skill', skill: 'standing_storm' }, field: 'lifeOnHit', value: 2 }), '+2 적중 시 생명력 회복 (머무는 폭풍)');
  assert.equal(describeSkillMod(content, { target: { type: 'skill', skill: 'storm_bolt' }, field: 'manaCostPercent', value: -0.2 }), '-20% 마나 소모량 (폭풍 화살)');
});

void test('a tree line keeps the half percent the place gives', (): void => {
  assert.equal(describeExactMod({ stat: 'critChance', op: 'add', value: 0.015 }), '+1.5% 치명타 확률');
  assert.equal(describeExactMod({ stat: 'damagePercent', op: 'add', value: -0.2 }), '−20% 피해량');
  assert.equal(describeExactMod({ stat: 'maxLife', op: 'add', value: 30 }), '+30 최대 생명력');
});
