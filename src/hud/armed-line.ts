import type { Content } from '../../sim/content/types.ts';
import { weaponGroup } from '../../sim/weapons.ts';
import type { ArmedWhere } from '../../sim/world/types.ts';

export interface ArmedLine {
  readonly title: string;
  readonly subtitle: string | null;
}

const PLACES: Readonly<Record<ArmedWhere | 'unknown', string>> = { hand: '손에 장착되었습니다', bag: '가방에 지급되었습니다', ground: '발밑에 놓였습니다', unknown: '지급되었습니다' };

export function armedLine(content: Content, group: string, base: string, where: ArmedWhere | null): ArmedLine {
  const needs: string = weaponGroup(content, group)?.needs ?? '무기';
  return { title: `${needs} · ${where === null ? PLACES.unknown : PLACES[where]}`, subtitle: content.itemBases.get(base)?.name ?? null };
}
