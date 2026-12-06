import { tagPart } from './hud-gate.ts';
import type { Content } from '../../sim/content/types.ts';
import { xpToNextLevel } from '../../sim/progression.ts';
import type { XpReduction } from '../../sim/content/types.ts';
import type { NoticeReason, PlayerState, World } from '../../sim/world/types.ts';
import { clamp01, el, setText } from './dom.ts';
import { reducedLine } from './xp-note.ts';

const STATUS = {
  noticeMs: 1800,
  reducedMs: 4000,
  xpStep: 0.002,
} as const;

const NOTICE_TEXT: Readonly<Record<NoticeReason, string>> = {
  wrong_weapon: '다른 무기를 장착해야 합니다.',
  wall_full: '벽이 최대 길이에 도달했습니다.',
  no_mana: '마나가 부족합니다.',
  on_cooldown: '아직 사용할 수 없습니다.',
  inventory_full: '인벤토리가 가득 찼습니다.',
  flask_empty: '물약이 비어 있습니다.',
  life_full: '생명력이 이미 가득 찼습니다.',
  mana_full: '마나가 이미 가득 찼습니다.',
  no_gold: '골드가 부족합니다.',
  stash_full: '창고가 가득 찼습니다.',
  legendary_limit: '전설 아이템을 이미 3개 장착하고 있습니다.',
  portal_town: '이곳에서는 차원문을 열 수 없습니다.',
  portal_boss: '전투 중에는 차원문을 열 수 없습니다.',
  unidentified: '장착하려면 먼저 감정해야 합니다.',
  run_refused: '해당 던전 입장 조건을 설정할 수 없습니다.',
  duel_gear: '결투를 위해 기존 장비를 별도로 보관했습니다.',
};

export interface Notices {
  readonly element: HTMLElement;
  show(reason: NoticeReason): void;
  say(text: string): void;
}

export interface XpBar {
  readonly element: HTMLElement;
  update(player: PlayerState, content: Content): void;
  gained(reduced: XpReduction | null): void;
}

export interface WorldStatus {
  update(world: World): void;
}

export function createNotices(parent: HTMLElement): Notices {
  const element: HTMLDivElement = el('div', 'hud-notice', parent);
  let timer: number | null = null;
  const say = (text: string): void => {
    setText(element, text, true);
    element.classList.add('visible');
    if (timer !== null) window.clearTimeout(timer);
    timer = window.setTimeout((): void => {
      element.classList.remove('visible');
      timer = null;
    }, STATUS.noticeMs);
  };
  return {
    element,
    say,
    show(reason: NoticeReason): void {
      say(NOTICE_TEXT[reason]);
    },
  };
}

export function createXpBar(parent: HTMLElement): XpBar {
  const element: HTMLDivElement = el('div', 'hud-xp', parent);
  tagPart(element, 'xp');
  const level: HTMLDivElement = el('div', 'xp-level', element);
  const track: HTMLDivElement = el('div', 'xp-track', element);
  const fill: HTMLDivElement = el('div', 'xp-fill', track);
  const note: HTMLDivElement = el('div', 'xp-note', element);
  let shown: number = -1;
  let noteTimer: number | null = null;
  return {
    element,
    gained(reduced: XpReduction | null): void {
      const line: string | null = reducedLine(reduced);
      if (line === null) return;
      setText(note, line, note.classList.contains('visible'));
      note.classList.add('visible');
      if (noteTimer !== null) window.clearTimeout(noteTimer);
      noteTimer = window.setTimeout((): void => {
        note.classList.remove('visible');
        noteTimer = null;
      }, STATUS.reducedMs);
    },
    update(player: PlayerState, content: Content): void {
      setText(level, String(player.level), true);
      const need: number = xpToNextLevel(content.player.xp, player.level);
      const fraction: number = need > 0 ? clamp01(player.xp / need) : 0;
      const quantised: number = Math.round(fraction / STATUS.xpStep) * STATUS.xpStep;
      if (quantised === shown) return;
      shown = quantised;
      fill.style.transform = `scaleX(${quantised})`;
    },
  };
}

export function createSurgeStatus(parent: HTMLElement): WorldStatus {
  const element: HTMLDivElement = el('div', 'hud-top', parent);
  const surge: HTMLDivElement = el('div', 'surge-label', element);
  const gather: HTMLDivElement = el('div', 'surge-gather', element);
  let gathering: boolean | null = null;
  let surging: boolean | null = null;
  return {
    update(world: World): void {
      const inSurgeZone: boolean = world.zone.surge !== null;
      if (inSurgeZone !== surging) {
        surging = inSurgeZone;
        element.classList.toggle('visible', inSurgeZone);
      }
      if (inSurgeZone) setText(surge, `폭풍 쇄도 ${world.surge}단계`, true);
      const timer: number | null = world.surgeTimer;
      const active: boolean = timer !== null;
      if (timer !== null) setText(gather, `폭풍이 모여듭니다… ${Math.max(0, Math.ceil(timer))}`, true);
      if (active !== gathering) {
        gathering = active;
        gather.classList.toggle('visible', active);
      }
    },
  };
}
