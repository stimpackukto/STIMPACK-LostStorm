import type { ZoneExit } from '../../../sim/content/types.ts';
import type { FlaskDef } from '../../../sim/content/flasks.ts';
import type { ActionDef, SlotDefault } from '../../../src/settings/bindings.ts';
import { actionTable } from '../../../src/settings/bindings.ts';
import type { GuideData } from '../data.ts';
import { item, skill, zone } from '../data.ts';
import { bullets, esc, kbd, link, list, note, para, percent, section, seconds, subsection, table, terms } from '../html.ts';
import type { PageBody } from '../layout.ts';

const KEY_NAMES: Readonly<Record<string, string>> = {
  mouse_left: '마우스 왼쪽 버튼',
  mouse_right: '마우스 오른쪽 버튼',
  Space: 'Space',
  Tab: 'Tab',
  Escape: 'Esc',
  AltLeft: 'Alt',
  AltRight: 'Alt',
};

export function keyName(code: string): string {
  const named: string | undefined = KEY_NAMES[code];
  if (named !== undefined) return named;
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code;
}

function keys(codes: readonly string[]): string {
  const names: string[] = [...new Set(codes.map(keyName))];
  return names.map(kbd).join(' 또는 ');
}

function slotDefaults(data: GuideData): SlotDefault[] {
  return data.content.player.skillBar.map((slot): SlotDefault => ({ name: slot.skill === null ? `스킬 슬롯 ${slot.label}` : skill(data, slot.skill).name, bindings: slot.bindings }));
}

export function controlRows(data: GuideData): string[][] {
  const actions: readonly ActionDef[] = actionTable(slotDefaults(data), { flasks: data.content.flasks.length, ladder: true });
  return actions.filter((action: ActionDef): boolean => action.defaults.length > 0).map((action: ActionDef): string[] => [esc(action.label), keys(action.defaults)]);
}

function flask(data: GuideData, resource: FlaskDef['resource']): FlaskDef {
  const found: FlaskDef | undefined = data.content.flasks.find((entry: FlaskDef): boolean => entry.resource === resource);
  if (found === undefined) throw new Error(`no ${resource} flask`);
  return found;
}

function flaskLine(entry: FlaskDef, key: number): string {
  const uses: number = Math.floor(entry.maxCharges / entry.chargesPerUse);
  return `<b>${esc(entry.name)}</b> (${kbd(String(key))} 키): ${seconds(entry.duration)} 동안 최대 ${entry.resource === 'life' ? '생명력' : '마나'}의 ${percent(entry.share)}를 회복하며, 최소 회복량은 ${entry.amount}입니다. 최대 충전량은 ${entry.maxCharges}, 사용당 소모량은 ${entry.chargesPerUse}이므로 완전히 충전하면 ${uses}회 사용할 수 있습니다. 적을 처치할 때마다 ${entry.chargesPerKill}만큼 충전됩니다.`;
}

export function gateLevel(data: GuideData): number {
  const exit: ZoneExit | undefined = zone(data, 'hall_of_time').exits.find((entry: ZoneExit): boolean => entry.to === 'keepers_gate');
  const level: number | undefined = (exit?.requires ?? []).flatMap((condition): number[] => (condition.type === 'level' ? [condition.atLeast] : []))[0];
  if (level === undefined) throw new Error('the Last Gate has no level');
  return level;
}

function questNames(data: GuideData): string[] {
  return [...data.content.quests.values()].map((quest): string => `<b>${esc(quest.name)}</b>`);
}

function hideoutPeople(data: GuideData): string[] {
  return [...data.content.npcs.values()].map((npc): string => esc(npc.name));
}

export function startPage(data: GuideData): PageBody {
  const life: FlaskDef = flask(data, 'life');
  const mana: FlaskDef = flask(data, 'mana');
  const trade = data.content.trade;
  const penalty: string = percent(data.content.player.deathPenalty.xpPercent);
  const gate: number = gateLevel(data);
  return {
    kicker: '가이드',
    title: '시작하기',
    lede: '조작법부터 게임 시작 후 첫 10분까지, 알아두면 좋은 정보를 소개합니다.',
    description: 'The Lost Storm 시작 가이드: PC와 모바일 조작법, 초반 진행, 물약, 은신처, 상인, 경매장, 순간이동 지점과 지도.',
    body: [
      section(
        'controls',
        '조작법',
        [
          para('바닥을 클릭하면 이동합니다. 적을 클릭하면 공격하고, 아이템을 클릭하면 줍고, 인물을 클릭하면 대화하며, 출구를 클릭하면 통과합니다. 버튼을 누르고 있으면 이동이나 공격을 계속합니다. Shift 키를 누른 채 클릭하면 제자리에서 공격합니다. 마우스 휠로 화면을 확대하거나 축소할 수 있습니다.'),
          table({ head: ['동작', '키'], rows: controlRows(data), caption: '새 캐릭터의 기본 조작키' }),
          para(`마우스 왼쪽 버튼, Shift, Enter를 제외한 모든 키는 ${kbd('Esc')} → 설정 → 조작에서 변경할 수 있습니다. 대부분의 스킬 슬롯은 처음에 비어 있으며, ${link('/guide/tree/', '스킬 트리')}에서 습득한 스킬은 첫 번째 빈 슬롯에 배치됩니다. 순위표는 서버에 연결된 경우에만 열 수 있습니다.`),
          subsection(
            '모바일 조작법',
            bullets([
              '휴대폰을 가로로 돌리세요.',
              '화면 왼쪽을 드래그하거나 바닥을 터치하여 이동하세요.',
              '적을 터치하여 공격하고 두 손가락으로 확대 또는 축소하세요.',
              '스킬 버튼은 전방의 가장 가까운 적을 자동으로 조준하므로 직접 조준할 필요가 거의 없습니다.',
              '물약 버튼에는 남은 사용 횟수가 표시됩니다.',
              '상단 버튼으로 가방, 캐릭터 정보, 스킬 트리, 지도, 메뉴를 열 수 있습니다. 이름표 버튼을 누르면 Alt 키를 누른 것처럼 바닥에 있는 모든 물체의 이름이 표시됩니다.',
            ]),
          ),
        ].join('\n'),
      ),
      section(
        'first',
        '초반 10분',
        [
          para(
            `아무것도 들지 않은 채 ${esc(zone(data, 'between').name)}에서 깨어납니다. ${esc(item(data, 'worn_journal').name)}을 읽으면 무기가 나타납니다. 남성 캐릭터는 ${esc(item(data, 'rusted_blade').name)}, 여성 캐릭터는 ${esc(item(data, 'worn_crossbow').name)}를 얻습니다. 일지와 무기를 모두 확보하면 출구가 열립니다.`,
            `${esc(zone(data, 'hall_of_time').name)}에서 전투가 시작됩니다. ${kbd('Space')} 키로 구르기를 배웁니다. ${esc(skill(data, 'dodge_roll').description)} 적절한 순간에 구르면 물약보다 더 많은 생명력을 아낄 수 있습니다.`,
            '적은 무리를 지어 나타나며 캐릭터 레벨에 맞춰 강해집니다. 따라서 성장해도 전투 난이도가 유지됩니다. 이곳에서 공중에 떠 있는 거품 형태의 첫 순간을 발견할 수 있습니다. 안으로 들어가면 거품이 닫히고 내부의 적들이 공격합니다. 적을 모두 처치하면 나갈 수 있습니다. 일찍 벗어나면 거품이 사라졌다가 몇 초 후 다시 나타납니다.',
            `첫 순간을 완료하고 수호자의 첫 가르침을 받으면 레벨 상승 보상과 별도로 ${link('/guide/tree/', '스킬 트리')} 포인트를 각각 1개씩 얻습니다. 포인트를 아껴 두지 말고 사용하세요.`,
            `전당 동쪽에는 ${esc(zone(data, 'hideout').name)}이 있습니다. 보스가 기다리는 ${esc(zone(data, 'keepers_gate').name)}으로 가는 길은 ${gate}레벨부터 열립니다.`,
          ),
          para(`퀘스트 진행 순서: ${list(questNames(data))}. 금색 ${kbd('!')} 표시는 현재 단계의 목표 인물이나 장소를 나타냅니다. 수호자의 설명을 놓쳤다면 다시 대화하여 들을 수 있습니다.`),
        ].join('\n'),
      ),
      section(
        'flasks',
        '물약',
        [
          para('모든 캐릭터는 동일한 두 종류의 물약을 지닙니다. 물약은 드롭되지 않고 가방 공간을 차지하지 않으며 교체할 필요가 없습니다.'),
          bullets([flaskLine(life, 1), flaskLine(mana, 2)]),
          para(`회복할 자원이 이미 가득 차 있으면 물약이 사용되지 않아 낭비되지 않습니다. 사용 간격은 ${seconds(life.cooldown)}이며, 은신처에 도착하거나 순간이동 지점을 밟으면 두 물약이 모두 충전됩니다.`),
          note('위급해지기 전에 물약을 사용하세요. 생명력은 즉시 회복되지 않고 몇 초에 걸쳐 회복됩니다.'),
        ].join('\n'),
      ),
      section(
        'hideout',
        '은신처',
        [
          para(`${esc(zone(data, 'hideout').name)}은 적이 들어올 수 없는 안전한 장소입니다. 이곳에는 ${list(hideoutPeople(data))}, 아이템 ${trade.stashSize}개를 보관할 수 있는 보관함과 순간이동 지점이 있습니다. 서버에 연결하면 다른 플레이어를 만나고 ${kbd('Enter')} 키로 채팅할 수 있습니다.`),
          para(`사망하면 다음 레벨에 필요한 경험치의 ${penalty}를 잃지만 레벨 자체는 내려가지 않습니다. 잠시 후 부활하며 ${seconds(data.content.player.respawnInvulnerability)} 동안 피해를 받지 않습니다. 마지막으로 통과한 체크포인트나 은신처의 모닥불에서 부활할 수 있습니다.`),
        ].join('\n'),
      ),
      section(
        'trader',
        '상인',
        [
          para(`수호자 상인은 캐릭터 레벨에 맞는 아이템 ${trade.stockSize}개를 판매합니다. 대부분 일반 등급이며 마법 등급과 드물게 희귀 등급도 등장합니다. 다른 지역에서 돌아올 때마다 상품이 바뀌므로 다시 확인하세요.`),
          para(`상인에게 아이템을 판매하면 구매 가격의 ${percent(trade.price.sellRatio)}를 받습니다. 실수로 판매했다면 최근 판매한 아이템 ${trade.buybackSize}개를 판매 가격 그대로 되살 수 있습니다. 스토리 관련 아이템은 판매할 수 없습니다.`),
        ].join('\n'),
      ),
      section(
        'auction',
        '경매장',
        [
          para('수호자 경매인이 운영하는 경매장에서는 플레이어끼리 아이템을 거래할 수 있습니다. 서버에 연결되어 있고 캐릭터가 서버에 저장되어 있어야 이용할 수 있습니다.'),
          terms([
            ['검색', '판매 중인 아이템을 슬롯, 희귀도, 레벨, 가격으로 검색합니다.'],
            ['판매', '가방에 있는 아이템을 판매 등록합니다.'],
            ['내 거래', '판매 중이거나 판매 완료된 내 아이템을 확인합니다.'],
            ['거래 내역', '완료된 모든 거래를 확인합니다.'],
          ]),
          para('월드에서 직접 획득한 아이템만 다른 플레이어에게 판매할 수 있습니다. 상인에게 구매한 아이템이나 스토리 관련 아이템은 판매할 수 없습니다. 판매할 수 없는 아이템은 경매인이 그 이유를 안내합니다.'),
        ].join('\n'),
      ),
      section(
        'map',
        '순간이동 지점과 지도',
        [
          para(`순간이동 지점을 밟으면 활성화되며 물약이 충전되고 다시 돌아올 수 있는 장소가 됩니다. 현재 유일한 순간이동 지점은 ${esc(zone(data, 'hideout').name)}에 있습니다.`),
          para(`${kbd('M')} 키로 발견한 모든 지역의 지도를 열 수 있습니다. ${kbd('Tab')} 키를 누르면 화면 구석의 미니맵이 전체 화면 지도로 전환됩니다. 미니맵을 클릭하면 해당 위치로 이동합니다.`),
          para(`${kbd('Alt')} 키를 누르면 바닥에 있는 모든 아이템의 이름이 표시됩니다. 아이템은 직접 클릭해야 획득할 수 있습니다.`),
        ].join('\n'),
      ),
      section('next', '다음 단계', para(`${link('/guide/combat/', '전투 시스템')}을 읽은 뒤 ${link('/guide/builds/', '빌드')}를 선택하여 성장 경로를 따라가세요. 관문은 ${gate}레벨에 열리지만 한두 레벨 더 성장한 후 도전하면 보스를 더 쉽게 처치할 수 있습니다.`)),
    ].join('\n'),
  };
}
