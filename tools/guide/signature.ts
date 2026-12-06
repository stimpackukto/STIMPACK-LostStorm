import type { Content, ItemBaseDef, SkillTreeNodeDef, SkillVariant, WeaponGroup } from '../../sim/content/types.ts';
import { findNode, placeLinks, startingPlaces } from '../../sim/progression.ts';
import type { GuideData } from './data.ts';
import { path, place, skill } from './data.ts';
import { droppedWeapons, weaponNames } from './facts.ts';
import { esc, para, section } from './html.ts';

export interface Signature {
  readonly place: string;
  readonly skill: string | null;
}

export const SIGNATURES: Readonly<Record<string, Signature>> = {
  stormcaller: { place: 'twice_told_bolt', skill: 'storm_bolt' },
  bulwark: { place: 'heaving_cleave', skill: 'cleave' },
  whirlwind: { place: 'endless_turn', skill: 'cleave' },
  windrunner: { place: 'fanned_shot', skill: 'cleave' },
  'echo-weaver': { place: 'twice_remembered', skill: null },
};

export function signatureOf(id: string): Signature {
  const found: Signature | undefined = SIGNATURES[id];
  if (found === undefined) throw new Error(`the build ${id} has no signature in the guide`);
  return found;
}

export function shortestRoute(content: Content, goal: string): string[] {
  const links: ReadonlyMap<string, readonly string[]> = placeLinks(content);
  const before: Map<string, string | null> = new Map<string, string | null>();
  const queue: string[] = [];
  for (const start of startingPlaces(content)) {
    before.set(start, null);
    queue.push(start);
  }
  for (let index: number = 0; index < queue.length && !before.has(goal); index += 1) {
    for (const next of links.get(queue[index] ?? '') ?? []) {
      if (before.has(next)) continue;
      before.set(next, queue[index] ?? null);
      queue.push(next);
    }
  }
  if (!before.has(goal)) throw new Error(`no route reaches ${goal}`);
  const order: string[] = [];
  for (let at: string | null = goal; at !== null; at = before.get(at) ?? null) order.unshift(at);
  return order;
}

export function signatureFamily(content: Content, node: SkillTreeNodeDef): WeaponGroup | null {
  return content.chart.weaponGroups.find((group: WeaponGroup): boolean => group.path === node.path) ?? null;
}

function wornForm(content: Content, family: WeaponGroup | null, held: string): string {
  if (family === null) return held;
  const change: SkillVariant | undefined = [...content.itemBases.values()]
    .filter((base: ItemBaseDef): boolean => base.weaponKind !== null && family.kinds.includes(base.weaponKind))
    .flatMap((base: ItemBaseDef): readonly SkillVariant[] => base.variants)
    .find((variant: SkillVariant): boolean => variant.skill === held);
  return change?.becomes ?? held;
}

export interface SignatureFacts {
  readonly node: SkillTreeNodeDef;
  readonly family: WeaponGroup | null;
  readonly route: readonly string[];
  readonly held: string | null;
  readonly worn: string | null;
  readonly becomes: string | null;
}

export function signatureFacts(content: Content, id: string): SignatureFacts {
  const signature: Signature = signatureOf(id);
  const node: SkillTreeNodeDef | null = findNode(content, signature.place);
  if (node === null) throw new Error(`the signature ${signature.place} is not on the tree`);
  const family: WeaponGroup | null = signatureFamily(content, node);
  const worn: string | null = signature.skill === null ? null : wornForm(content, family, signature.skill);
  const change: SkillVariant | undefined = node.variants.find((variant: SkillVariant): boolean => variant.skill === worn) ?? node.variants[0];
  return { node, family, route: shortestRoute(content, node.id), held: signature.skill, worn, becomes: change?.becomes ?? null };
}

function skillWords(data: GuideData, facts: SignatureFacts): string {
  if (facts.held === null) return '';
  const held: string = esc(skill(data, facts.held).name);
  const worn: string = facts.worn === null || facts.worn === facts.held || facts.family === null ? '' : ` (${esc(facts.family.needs)} 조건에서 ${esc(skill(data, facts.worn).name)}(으)로 변경)`;
  return `, 스킬 바에 ${held} 배치${worn}`;
}

function outcome(data: GuideData, facts: SignatureFacts): string {
  if (facts.becomes === null) return `${esc(facts.node.name)}을 활성화합니다`;
  const from: string = facts.worn === null ? esc(facts.node.name) : esc(skill(data, facts.worn).name);
  return `${from} 스킬이 ${esc(skill(data, facts.becomes).name)}(으)로 변경됩니다`;
}

export function signatureSection(data: GuideData, id: string): string {
  const facts: SignatureFacts = signatureFacts(data.content, id);
  const arm: string = esc(path(data, facts.node.path).name);
  const weapons: string =
    facts.family === null
      ? `${arm} 경로의 모든 노드는 무기 종류와 관계없이 적용되므로 피해량이 가장 높은 무기를 장착하세요.`
      : `${arm} 경로의 모든 스킬은 어떤 무기로도 사용할 수 있지만 ${esc(facts.family.needs)} 조건을 충족하면 더 강력해집니다. 추천 무기: ${weaponNames(droppedWeapons(data, (base: ItemBaseDef): boolean => base.weaponKind !== null && (facts.family?.kinds.includes(base.weaponKind) ?? false)))}. 무기 피해량 보너스는 해당 무기에만 적용됩니다.`;
  const names: string[] = facts.route.map((step: string): string => esc(place(data, step).name));
  const wear: string = facts.family === null ? '임의의 무기 장착' : `${esc(facts.family.needs)} 조건에 맞는 무기 장착`;
  const steps: string = `<ol class="signature-route">${names.map((name: string): string => `<li>${name}</li>`).join('')}</ol>`;
  return section(
    'signature',
    '추천 무기와 핵심 특성',
    [
      para(weapons),
      para(`이 빌드의 핵심 노드는 ${esc(facts.node.name)}입니다: ${esc(facts.node.description)}`),
      steps,
      para(`최단 성장 경로는 위의 ${names.length}개 노드를 순서대로 활성화하는 것입니다. 준비 조건: ${wear}${skillWords(data, facts)}. 이후 ${outcome(data, facts)}.`),
    ].join('\n'),
  );
}
