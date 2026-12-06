import type { FlaskDef } from '../../sim/content/flasks.ts';
import type { FlaskOffer } from '../../sim/world/flask-tiers.ts';
import { tieredFlask } from '../../sim/world/flask-tiers.ts';
import { flaskRestores } from '../../sim/world/flasks.ts';
import { goldShortText } from './gold-short.ts';

export type FlaskOfferState = FlaskOffer['kind'];

export interface FlaskOfferView {
  readonly state: FlaskOfferState;
  readonly name: string;
  readonly tier: string;
  readonly next: string;
  readonly need: string;
  readonly price: number | null;
}

const RESOURCE_WORD: Readonly<Record<FlaskDef['resource'], string>> = { life: '생명력', mana: '마나' };

function seconds(value: number): string {
  return `${Number(value.toFixed(1))}초`;
}

function restoreText(def: FlaskDef, maximum: number): string {
  return `${seconds(def.duration)} 동안 ${RESOURCE_WORD[def.resource]} ${Math.round(flaskRestores(def, maximum))} 회복`;
}

function chargesText(now: FlaskDef, next: FlaskDef): string {
  const parts: string[] = [];
  if (next.maxCharges !== now.maxCharges) parts.push(`최대 충전량 ${next.maxCharges}`);
  if (next.chargesPerKill !== now.chargesPerKill) parts.push(`처치당 충전량 ${next.chargesPerKill}`);
  return parts.length === 0 ? '' : `, ${parts.join(', ')}`;
}

function tierText(base: FlaskDef, tier: number): string {
  return tier === 0 ? `기본 단계 · 강화 ${base.tiers.length}단계` : `강화 ${tier}/${base.tiers.length}단계`;
}

export function flaskOfferView(base: FlaskDef, offer: FlaskOffer, maximum: number, gold: number): FlaskOfferView {
  const now: FlaskDef = tieredFlask(base, offer.tier);
  const shared: Pick<FlaskOfferView, 'name' | 'tier' | 'state'> = { name: base.name, tier: tierText(base, offer.tier), state: offer.kind };
  if (offer.kind === 'top') return { ...shared, next: `${restoreText(now, maximum)}`, need: '최대 강화 완료', price: null };
  const next: FlaskDef = tieredFlask(base, offer.tier + 1);
  const line: string = `${restoreText(next, maximum)}${chargesText(now, next)} (현재: ${restoreText(now, maximum)})`;
  return { ...shared, next: line, need: needText(offer, gold), price: offer.next.price };
}

function needText(offer: Exclude<FlaskOffer, { readonly kind: 'top' }>, gold: number): string {
  let need: string;
  switch (offer.kind) {
    case 'locked':
      need = `필요 레벨: ${offer.next.level}`;
      break;
    case 'short':
      need = goldShortText(offer.next.price, gold);
      break;
    case 'ready':
      need = '강화 가능';
      break;
  }
  return need;
}
