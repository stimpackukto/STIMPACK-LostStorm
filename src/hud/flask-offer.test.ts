import assert from 'node:assert/strict';
import { test } from 'node:test';
import { must } from '../../test/support.ts';
import { loadContent } from '../../sim/content/content.ts';
import type { FlaskDef, FlaskTier } from '../../sim/content/flasks.ts';
import type { Content } from '../../sim/content/types.ts';
import { flaskOffer } from '../../sim/world/flask-tiers.ts';
import { flaskOfferView } from './flask-offer.ts';
import type { FlaskOfferView } from './flask-offer.ts';
import { goldShortText } from './gold-short.ts';

const content: Content = loadContent();
const life: FlaskDef = must(content.flasks[0], 'life');
const first: FlaskTier = must(life.tiers[0], 'first');
const third: FlaskTier = must(life.tiers[2], 'third');

void test('the next tier is told in plain numbers for this hero, beside what the flask gives now', (): void => {
  const view: FlaskOfferView = flaskOfferView(life, flaskOffer(life, 0, first.level, first.price), 1000, first.price);
  assert.equal(view.state, 'ready');
  assert.equal(view.name, '생명력 물약');
  assert.equal(view.tier, `기본 단계 · 강화 ${life.tiers.length}단계`);
  assert.equal(view.next, `${first.duration}초 동안 생명력 ${Math.round(first.share * 1000)} 회복 (현재: ${life.duration}초 동안 생명력 ${Math.round(life.share * 1000)} 회복)`);
  assert.equal(view.price, first.price);
  assert.equal(view.need, '강화 가능');
});

void test('a short purse says how much is missing, and a locked tier names its level', (): void => {
  const short: FlaskOfferView = flaskOfferView(life, flaskOffer(life, 0, first.level, 40), 300, 40);
  assert.equal(short.state, 'short');
  assert.equal(short.need, `${first.price - 40} 골드 부족`);
  assert.equal(goldShortText(first.price, 40), short.need);
  const locked: FlaskOfferView = flaskOfferView(life, flaskOffer(life, 0, 1, 1e6), 300, 1e6);
  assert.equal(locked.need, `필요 레벨: ${first.level}`);
});

void test('a tier that adds charges says so, and the top tier offers nothing more', (): void => {
  const more: FlaskOfferView = flaskOfferView(life, flaskOffer(life, 2, third.level, third.price), 1000, third.price);
  assert.match(more.next, new RegExp(`최대 충전량 ${third.maxCharges}, 처치당 충전량 ${third.chargesPerKill}`));
  const top: FlaskOfferView = flaskOfferView(life, flaskOffer(life, life.tiers.length, 99, 0), 1000, 0);
  assert.equal(top.state, 'top');
  assert.equal(top.price, null);
  assert.equal(top.need, '최대 강화 완료');
  assert.equal(top.tier, `강화 ${life.tiers.length}/${life.tiers.length}단계`);
});
