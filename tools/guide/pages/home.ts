import type { GuideData } from '../data.ts';
import { esc, link, para, section } from '../html.ts';
import type { PageBody } from '../layout.ts';
import { BUILD_NOTES } from './build-notes.ts';
import { buildCards } from './builds.ts';

export interface GuideTopic {
  readonly href: string;
  readonly name: string;
  readonly line: string;
}

export const GUIDE_TOPICS: readonly GuideTopic[] = [
  { href: '/guide/start/', name: '시작하기', line: '조작법, 초반 10분, 물약, 은신처, 상인과 경매장.' },
  { href: '/guide/combat/', name: '전투 시스템', line: '피해량, 치명타, 방어력, 저항, 경직, 경험치, 몬스터 무리와 첫 번째 보스.' },
  { href: '/guide/skills/', name: '스킬', line: '모든 스킬의 효과, 소모량, 습득 방법과 변경 요소.' },
  { href: '/guide/tree/', name: '스킬 트리', line: '포인트, 다섯 가지 성장 경로, 핵심 특성과 초기화 비용.' },
  { href: '/guide/items/', name: '아이템', line: '장비 슬롯, 희귀도, 무작위 옵션, 모든 무기와 전설 아이템.' },
  { href: '/guide/builds/', name: '빌드', line: '다섯 가지 빌드의 성장 경로와 측정 수치 비교.' },
];

function topicCard(topic: GuideTopic): string {
  return `<li><a href="${esc(topic.href)}"><span class="card-name">${esc(topic.name)}</span><span class="card-line">${esc(topic.line)}</span></a></li>`;
}

export function homePage(data: GuideData): PageBody {
  return {
    kicker: 'The Lost Storm',
    title: '플레이어 가이드',
    lede: '게임에서 자세히 설명하지 않는 시스템과 실제 게임에서 측정한 다섯 가지 캐릭터 육성 방법을 소개합니다.',
    description: 'The Lost Storm 플레이어 가이드: 시작하기, 전투, 스킬, 스킬 트리, 아이템 및 다섯 가지 빌드.',
    body: [
      section('contents', '가이드 목차', `<ul class="cards">${GUIDE_TOPICS.map(topicCard).join('')}</ul>`),
      section('builds', '빌드', [para(`포인트를 어디에 투자할지 고민되나요? 자신에게 맞는 빌드를 선택하고 성장 경로를 따라가세요. ${link('/guide/builds/', '다섯 가지 빌드 비교')}.`), buildCards(data, BUILD_NOTES)].join('\n')),
      section('alpha', '가이드 소개', para('The Lost Storm은 알파 버전으로 자주 변경됩니다. 이 가이드는 현재 게임의 내용을 설명합니다. 수치, 명칭, 비용, 성장 경로는 사이트 빌드 시 게임 데이터에서 읽어 오므로 게임이 변경되면 가이드도 함께 변경됩니다.')),
    ].join('\n'),
  };
}
