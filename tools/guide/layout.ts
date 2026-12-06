import { esc } from './html.ts';

export interface NavEntry {
  readonly href: string;
  readonly label: string;
}

export interface PageBody {
  readonly kicker: string;
  readonly title: string;
  readonly lede: string;
  readonly description: string;
  readonly body: string;
}

export interface PageFrame {
  readonly href: string;
  readonly kicker: string;
  readonly title: string;
  readonly lede: string;
  readonly body: string;
  readonly nav: readonly NavEntry[];
  readonly next: NavEntry | null;
  readonly current: string;
}

function navLink(entry: NavEntry, current: string): string {
  const here: boolean = entry.href === current;
  return `<a href="${esc(entry.href)}"${here ? ' aria-current="page"' : ''}>${esc(entry.label)}</a>`;
}

export function frame(page: PageFrame): string {
  const next: string = page.next === null ? '' : `<nav class="next" aria-label="다음 페이지"><a href="${esc(page.next.href)}"><span>다음</span>${esc(page.next.label)}</a></nav>`;
  return `<header class="bar">
<div class="bar-inner">
<a class="brand" href="/">The Lost Storm</a>
<a class="play" href="/play/">플레이</a>
</div>
<nav class="pages" aria-label="게임 가이드">${page.nav.map((entry: NavEntry): string => navLink(entry, page.current)).join('')}</nav>
</header>
<main class="page">
<header class="intro">
<p class="kicker">${esc(page.kicker)}</p>
<h1>${esc(page.title)}</h1>
<p class="lede">${page.lede}</p>
</header>
${page.body}
${next}
</main>
<footer class="foot">
<p>알파 버전을 기준으로 작성되었습니다. 이 페이지의 모든 수치는 사이트를 빌드할 때 게임 데이터에서 직접 읽어 오므로 게임이 변경되면 가이드도 함께 변경됩니다.</p>
<p><a href="/guide/">가이드</a><span aria-hidden="true">·</span><a href="/privacy.html">개인정보 처리방침</a><span aria-hidden="true">·</span><a href="/terms.html">이용약관</a><span aria-hidden="true">·</span><a href="https://mergestorm.ai">Mergestorm 제작</a></p>
</footer>`;
}
