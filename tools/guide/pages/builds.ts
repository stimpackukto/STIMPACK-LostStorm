import type { GuideData } from '../data.ts';
import { esc, link, para, section } from '../html.ts';
import type { PageBody } from '../layout.ts';
import type { BuildNotes } from './build-page.ts';
import { buildHref, BUILD_PAGE, comparison, mainSkillName, measuredMethod, namedMeasures } from './build-page.ts';
import { BUILD_NOTES } from './build-notes.ts';
import { measuredTable } from './measured-view.ts';

export const BUILDS_PAGE = {
  leading: 4,
} as const;

export function buildCard(data: GuideData, notes: BuildNotes): string {
  return `<li><a href="${esc(buildHref(notes.id))}"><span class="card-kind">${esc(notes.kind)} · ${esc(mainSkillName(data, notes))}</span><span class="card-name">${esc(notes.name)}</span><span class="card-line">${notes.forWho}</span></a></li>`;
}

export function buildCards(data: GuideData, all: readonly BuildNotes[]): string {
  return `<ul class="cards">${all.map((notes: BuildNotes): string => buildCard(data, notes)).join('')}</ul>`;
}

export function buildsPage(data: GuideData): PageBody {
  const top: number = Math.max(...data.spec.levels);
  const bossLevel: number = data.spec.levels[BUILD_PAGE.bossLevelIndex] ?? top;
  return {
    kicker: '가이드',
    title: '빌드',
    lede: '캐릭터를 육성하는 다섯 가지 방법입니다. 무기 유형별 빌드 네 가지와 모든 무기에 적용할 수 있는 빌드 하나를 소개합니다. 각 빌드에는 스킬 트리 성장 경로와 실제 게임에서 측정한 수치가 제공됩니다.',
    description: 'The Lost Storm의 다섯 가지 빌드: 지팡이, 중무기, 검, 석궁, 모든 무기에 적용 가능한 메아리 빌드. 각 빌드의 특징과 성장 경로, 측정된 속도, 사망 횟수 및 보스전 결과를 소개합니다.',
    body: [
      section(
        'pick',
        '빌드 선택',
        [
          para(
            `각 빌드 페이지에서는 추천 대상과 플레이 방식, ${top}레벨까지의 노드 선택 순서, 주력 스킬, 추천 장비 및 주의 사항을 안내합니다. 모든 빌드는 게임 자체의 시뮬레이션을 통해 여러 차례 플레이했으며, 표시된 수치는 추정치가 아닌 측정값입니다.`,
            '앞의 네 가지 빌드는 각각 하나의 무기, 속성 및 스킬 트리 경로에 특화되어 있습니다. 경로의 대부분 효과는 해당 무기를 장착했을 때만 적용되므로 빌드와 무기를 함께 선택하세요.',
          ),
          buildCards(data, BUILD_NOTES.slice(0, BUILDS_PAGE.leading)),
          para('모든 무기에 사용할 수 있는 빌드도 있습니다. 주력 공격이 두 번 적중하도록 만듭니다.'),
          buildCards(data, BUILD_NOTES.slice(BUILDS_PAGE.leading)),
        ].join('\n'),
      ),
      section(
        'numbers',
        '빌드 성능 비교',
        [
          para(`다섯 가지 빌드의 성능을 비교합니다. 빌드 이름을 선택하면 상세 페이지가 열립니다. 보스전은 대부분의 플레이어가 처음 보스를 만나는 ${bossLevel}레벨을 기준으로 측정했습니다.`),
          comparison(data, ''),
          measuredTable(namedMeasures(data), data.spec.levels, bossLevel),
          measuredMethod(data),
        ].join('\n'),
      ),
      section('new', '처음 플레이하시나요?', para(`${link('/guide/start/', '시작하기')}와 ${link('/guide/tree/', '스킬 트리 이용 방법')}를 먼저 읽어 보세요. 모든 빌드는 1레벨부터 시작할 수 있습니다.`)),
    ].join('\n'),
  };
}
