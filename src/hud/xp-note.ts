import type { XpReduction } from '../../sim/content/types.ts';

const LINES: Readonly<Record<XpReduction['side'], string>> = {
  below: '경험치 감소: 현재 지역 레벨이 캐릭터보다 너무 낮습니다.',
  above: '경험치 감소: 현재 지역 레벨이 캐릭터보다 너무 높습니다.',
};

export function reducedLine(reduced: XpReduction | null): string | null {
  return reduced === null ? null : LINES[reduced.side];
}
