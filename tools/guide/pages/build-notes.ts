import type { GuideData } from '../data.ts';
import { guideData, item, path, place, skill } from '../data.ts';
import {
  affixLine,
  afterRouteText,
  bossLevels,
  bossSpeedRank,
  carelessBossShare,
  carelessDeaths,
  deathWords,
  groupNeeds,
  groupWeapons,
  manaWeapons,
  modShare,
  placeLevel,
  speedRank,
  steadyBossShare,
  steadyBossLife,
  steadyDeaths,
  weaponNames,
} from '../facts.ts';
import { esc, percent } from '../html.ts';
import type { BuildNotes } from './build-page.ts';
import { buildName } from './build-page.ts';

function name(data: GuideData, id: string): string {
  return esc(place(data, id).name);
}

function skillName(data: GuideData, id: string): string {
  return esc(skill(data, id).name);
}

function pathName(data: GuideData, id: string): string {
  return esc(path(data, id).name);
}

function tank(data: GuideData): BuildNotes {
  const id: string = 'bulwark';
  const keystone: number = placeLevel(data, id, 'the_unmoved');
  const slow: string = percent(modShare(data, 'the_unmoved', 'moveSpeed'));
  const armour: string = percent(modShare(data, 'the_unmoved', 'armour'));
  const heave: number = placeLevel(data, id, 'heaving_cleave');
  const [first = 0] = bossLevels(data);
  return {
    id,
    ...buildName(id),
    mainSkill: null,
    forWho: '커다란 무기와 강력한 일격으로 모든 전투에서 살아남고 싶은 플레이어에게 추천합니다.',
    plays: [
      `적의 무리 한가운데서 적들을 불태우는 빌드입니다. 불씨 수호자는 화염, 생명력, 방어력 중심의 ${pathName(data, 'stone')} 경로를 따릅니다. ${groupNeeds(data, 'heavy')} 조건을 충족해야 경로의 효과가 적용됩니다. 초반에는 생존력을 우선 강화하고 이후 ${pathName(data, 'echo')} 경로로 넘어가 광역 공격을 강화합니다.`,
      `첫 포인트로 ${skillName(data, 'thunderclap')}을 습득하세요. 적에게 둘러싸이면 지면을 강타해 적을 밀쳐내고 경직시키며 불태웁니다. ${placeLevel(data, id, 'stone_held_breath')}레벨에는 ${skillName(data, 'held_breath')}을 습득합니다. 이동 중에도 오라를 유지하세요. 주변 적은 느려지고 자신의 이동 속도는 증가합니다.`,
      `${placeLevel(data, id, 'shoulder_through')}레벨의 ${name(data, 'shoulder_through')}은 구르기를 화염 폭발로 끝나는 돌진으로 바꿉니다. 적 무리에서 벗어나면서 공격할 수 있습니다. ${placeLevel(data, id, 'stone_banked_fire')}레벨에는 ${skillName(data, 'banked_fire')}을 습득합니다. 주변의 불길에 적이 오래 머물수록 더 강하게 타오릅니다.`,
      `${heave}레벨의 ${name(data, 'heaving_cleave')}은 ${skillName(data, 'cleave')}을 충전할 수 있게 합니다. 버튼을 놓으면 강력한 휩쓸기로 전방의 적을 멀리 밀쳐냅니다. ${placeLevel(data, id, 'stone_fire_burst')}레벨에는 ${skillName(data, 'firewall')}을 습득합니다. 버튼을 누른 채 지면을 드래그하여 적이 통과하지 못하는 화염벽을 만들고 접촉한 적을 불태웁니다.`,
      `${keystone}레벨에는 ${name(data, 'the_unmoved')}을 활성화합니다. 방어력 ${armour} 증가와 생명력 및 피해량 증가 효과를 얻는 대신 이동 속도가 ${slow} 감소합니다. 느려지지만 생존력이 크게 높아집니다.`,
    ],
    lean: [
      `충전한 ${skillName(data, 'cleave')}을 주력으로 사용하세요. ${name(data, 'heaving_cleave')}의 충전 공격은 빠른 공격보다 훨씬 강하고 적 무리를 밀쳐냅니다.`,
      `${name(data, 'gathered_clap')}을 활성화하면 적 무리를 조준해 앞쪽 지면을 갈라놓으세요. ${skillName(data, 'firewall')}로 퇴로를 막고 긴 회피 이동으로 다음 공격 위치를 잡으세요. ${skillName(data, 'held_breath')}의 지속 시간이 끝나기 전에 갱신하세요.`,
    ],
    lookFor: [
      `추천 중무기: ${weaponNames(groupWeapons(data, 'heavy'))}. 높은 피해량 덕분에 충전 휩쓸기와 잘 어울립니다.`,
      affixLine(data, 'hale'),
      affixLine(data, 'vital'),
      affixLine(data, 'plated'),
      affixLine(data, 'sturdy'),
      affixLine(data, 'mending'),
    ],
    avoid: [
      `중무기가 아닌 무기는 피하세요. 검, 지팡이 또는 석궁을 장착하면 ${pathName(data, 'stone')}의 생명력, 방어력, 화염 효과는 유지되지만 무기 피해량 보너스는 사라집니다. ${name(data, 'heaving_cleave')}과 ${name(data, 'shoulder_through')}의 스킬 변경 효과도 비활성화되며 스킬 트리에서 취소선으로 표시됩니다.`,
      '장비에서 피해량을 위해 생명력이나 방어력을 포기하지 마세요. 피해량은 이후 스킬 트리에서 확보하고 장비는 생존력을 높이는 데 사용하세요.',
      '빠른 적을 쫓아다니지 말고 다가오기를 기다리세요.',
    ],
    legendaries: [
      { item: 'groundbreaker', changes: `적 무리를 공격할 때마다 ${skillName(data, 'thunderclap')}이 발동하며, 오래 머물수록 받는 피해에 강해집니다.` },
      { item: 'anvilback_hauberk', changes: `충전 공격은 전방 휩쓸기와 주변 ${skillName(data, 'thunderclap')}을 동시에 발동하며 적중한 적마다 방어력을 얻습니다.` },
      { item: 'bellwether_helm', changes: '피격 자체가 공격 수단이 됩니다. 적 무리 속에 서 있으면 투구가 반격합니다.' },
    ],
    chase: `무기이므로 방어구 슬롯을 차지하지 않으며 자주 사용하는 ${skillName(data, 'cleave')}으로 ${skillName(data, 'thunderclap')}을 발동할 수 있습니다.`,
    strengths: [
      `높은 생존력. 측정 결과 신중한 플레이: ${deathWords(steadyDeaths(data, id))}, 부주의한 플레이: ${deathWords(carelessDeaths(data, id))}.`,
      `실수에도 강한 보스전. 부주의한 플레이에서도 ${first}레벨 보스전 승률은 ${percent(carelessBossShare(data, id, first))}였습니다.`,
    ],
    weakSpots: [
      `빠른 보스 처치에는 불리합니다. ${first}레벨 보스전 처치 속도 순위는 ${bossSpeedRank(data, id, first)}입니다. 승리할 수 있지만 시간이 걸립니다.`,
      '도망가거나 원거리 공격을 하는 적에게 약합니다. 접근 속도가 느립니다.',
    ],
    thin: [
      `현재 게임에는 별도의 양손 무기 분류가 없습니다. 중무기는 철퇴, 대형 망치, 대검 등이며 높은 피해량을 제공합니다.`,
      '시뮬레이션은 피해량과 생존력을 가장 높이는 무기를 장착하므로 항상 중무기를 사용하지는 않습니다. 따라서 측정값은 무기가 아닌 성장 경로를 기준으로 합니다.',
    ],
    marks: {
      stone_thunderclap: '첫 포인트입니다. 첫 전투부터 적과 거리를 확보합니다.',
      tempered_body: '초반 생명력과 생명력 재생 강화. 이때부터 생존력이 높아집니다.',
      shoulder_through: '구르기가 화염 폭발로 끝나는 돌진으로 변경됩니다.',
      stone_banked_fire: '적이 오래 머물수록 강해지는 주변 화염입니다.',
      heaving_cleave: '베기를 충전해 강력한 휩쓸기를 사용하세요. 빌드의 핵심입니다.',
      the_unmoved: `방어력 ${armour} 증가, 생명력과 피해량 증가, 이동 속도 ${slow} 감소.`,
      worn_groove: '이후부터 광역 피해를 강화합니다.',
    },
    afterRoute: afterRouteText(data, id, '생명력과 광역 효과를 추가로 강화하세요. 이후 경로는 생존력을 떨어뜨리지 않습니다.'),
  };
}

function whirlwind(data: GuideData): BuildNotes {
  const id: string = 'whirlwind';
  const whirl: number = placeLevel(data, id, 'whirling_cleave');
  const endless: number = placeLevel(data, id, 'endless_turn');
  const wake: number = placeLevel(data, id, 'long_wake');
  const undertow: number = placeLevel(data, id, 'wind_downdraught');
  const riptide: number = placeLevel(data, id, 'riptide');
  const race: number = placeLevel(data, id, 'blade_millrace');
  const echoes: number = placeLevel(data, id, 'twice_swung');
  const wheel: string = skillName(data, 'cleave_millwheel');
  const millwheel: string = esc(item(data, 'the_millwheel').name);
  const [first = 0, second = 0, top = 0] = bossLevels(data);
  return {
    id,
    ...buildName(id),
    mainSkill: wheel,
    forWho: '적 무리 속을 회전하며 적을 끌어모으고 전투 중 생명력을 회복하고 싶은 플레이어에게 추천합니다.',
    plays: [
      `대소용돌이는 ${pathName(data, 'blade')} 경로를 따릅니다. ${groupNeeds(data, 'blade')} 조건을 충족하면 회전 공격과 관련 스킬이 강화됩니다. ${whirl}레벨의 ${name(data, 'whirling_cleave')}은 ${skillName(data, 'cleave')}을 주변의 모든 적을 공격하는 회전기로 변경합니다. ${endless}레벨의 ${name(data, 'endless_turn')}은 이를 ${wheel}(으)로 바꾸며 버튼을 누른 채 이동하면서 계속 회전할 수 있습니다.`,
      `${wheel}이 적중할 때마다 회전력이 쌓여 회전 속도와 공격 범위가 증가하고 넘어지지 않습니다. 다음 노드인 ${name(data, 'millstone')}은 회전력 상한을 높이고 피해량에 비례한 생명력 회복 효과를 두 배 이상 강화하여 적 무리 속에서도 생존할 수 있게 합니다.`,
      `${undertow}레벨에는 ${skillName(data, 'downdraught')}을 습득합니다. 조준한 위치에 소용돌이를 만들어 적을 한곳으로 끌어모으므로 한 번의 회전으로 모두 공격할 수 있습니다.`,
      `${riptide}레벨에는 구르기가 ${skillName(data, 'dodge_roll_riptide')}(으)로 변경됩니다. 더 멀리 구르며 착지 위치에 급류를 남겨 적들을 끌어당깁니다. ${race}레벨에는 ${skillName(data, 'millrace')}을 습득합니다. ${wheel} 버튼을 놓으면 축적한 회전력을 파도로 방출합니다. 오래 유지할수록 피해량, 범위, 사거리 및 적중한 적의 기절 시간이 증가합니다. 적 무리에 파도를 발사하고 기절한 동안 회전 공격을 이어가세요. 이후 ${wheel}이 적 네 명을 적중시킬 때마다 각 물약이 한 번 충전됩니다.`,
      `${wake}레벨의 ${name(data, 'long_wake')}은 마지막 적중 이후 회전력을 더 오래 유지하여 다음 적 무리까지 이어갈 수 있게 합니다. 이전에 거쳐야 하는 ${name(data, 'racing_cloud')}은 석궁 전용 노드로 검을 장착하면 이동 속도 효과만 적용되지만 다음 노드에 도달하기 위해 선택합니다.`,
      `${echoes}레벨에는 ${pathName(data, 'echo')} 경로로 넘어가 ${name(data, 'twice_swung')}을 활성화합니다. 지속 회전 공격에는 메아리 효과 대신 매 회전의 피해량 증가 효과가 적용됩니다.`,
    ],
    lean: [
      `${wheel} 버튼을 누른 채 유지하세요. 적중할 때마다 마나를 조금 회복하지만 허공에서 회전하면 마나만 소모됩니다. 적 무리 사이를 이동할 때보다 적을 공격할 때 회전을 유지하세요.`,
      `무기를 사용하는 공격이므로 무기 피해량이 전체 피해량의 대부분을 차지합니다. 무기 스킬, 피해량 또는 공격 속도를 강화하는 노드는 회전 공격의 위력이나 빈도를 높입니다.`,
      `전설 검인 ${millwheel}은 ${name(data, 'endless_turn')}을 습득하기 전에도 ${skillName(data, 'cleave')}을 ${wheel}(으)로 변경합니다. 검으로 분류되므로 장착 시 ${pathName(data, 'blade')} 경로의 모든 효과가 유지됩니다.`,
    ],
    lookFor: [
      `공격 속도를 떨어뜨리지 않으면서 피해량이 높은 검: ${weaponNames(groupWeapons(data, 'blade'))}. 피해량 범위를 우선 확인하세요.`,
      affixLine(data, 'quick'),
      affixLine(data, 'honed'),
      affixLine(data, 'fleet'),
      affixLine(data, 'hale'),
      affixLine(data, 'jagged'),
    ],
    avoid: [
      `검이 아닌 무기는 피하세요. 중무기, 지팡이, 석궁을 장착하면 ${skillName(data, 'cleave')}의 회전 효과와 ${wheel}이 사라집니다. ${pathName(data, 'blade')}의 ${skillName(data, 'downdraught')}, ${skillName(data, 'millrace')}, 생명력과 속도 효과는 유지되지만 무기 피해량 보너스는 사라집니다.`,
      '회전 중단에 주의하세요. 마지막 적중 후 잠시 지나면 회전력이 사라지며 회전력이 없는 상태에서 시작하면 공격 속도가 느립니다.',
    ],
    legendaries: [
      { item: 'the_millwheel', changes: `${skillName(data, 'cleave')}이 이동 중에도 유지할 수 있는 회전 공격으로 바뀌므로 공격하기 위해 멈출 필요가 없습니다.` },
      { item: 'gyre_stitched_breeches', changes: `회전 공격이 적 무리를 끌어당기며 세 번째 회전마다 중심에서 ${skillName(data, 'thunderclap')}이 발동합니다.` },
      { item: 'grinders_bracers', changes: '공격하는 적이 많을수록 공격 속도와 피해량이 증가합니다.' },
    ],
    chase: `나머지 두 전설 장비는 ${skillName(data, 'cleave_whirl')}에도 적용되지만 ${millwheel}과 가장 잘 어울립니다. 버튼을 누르는 동안 회전이 계속됩니다.`,
    strengths: [
      '다수의 적에게 강합니다. 회전마다 주변의 모든 적을 공격하며 적중할수록 회전이 빨라집니다.',
      `레벨 육성. ${second}레벨 도달 속도 순위: ${speedRank(data, id, second)}.`,
      '기동성. 이동하면서 계속 회전할 수 있어 연속 전투에 유리합니다.',
      `성장 후 보스전에 강합니다. ${top}레벨에서 신중한 플레이의 보스전 승률은 ${percent(steadyBossShare(data, id, top))}, 평균 남은 생명력은 ${percent(steadyBossLife(data, id, top))}였습니다.`,
    ],
    weakSpots: [
      `초반 보스전에 약합니다. ${first}레벨에서 신중한 플레이 승률은 ${percent(steadyBossShare(data, id, first))}, 부주의한 플레이 승률은 ${percent(carelessBossShare(data, id, first))}였습니다. 다수의 적에 특화된 회전 공격은 단일 보스를 상대로 회전력을 쌓기 어렵습니다.`,
      `실수에 취약합니다. 공격을 막아 줄 방어 수단이 적습니다. 부주의한 플레이: ${deathWords(carelessDeaths(data, id))}.`,
    ],
    thin: [],
    marks: {
      heavy_hands: '초반에 피해량을 가장 크게 높이는 노드입니다.',
      whirling_cleave: '이곳에서 빌드가 본격적으로 시작됩니다.',
      endless_turn: `회전 공격이 ${wheel}(으)로 변경됩니다.`,
      millstone: '회전력과 피해량 기반 생명력 회복 효과를 강화합니다.',
      blade_millrace: `${wheel} 버튼을 놓으면 회전력을 소모해 적 무리를 기절시키는 파도를 발사합니다.`,
      racing_cloud: '석궁 전용 노드입니다. 검을 장착하면 이동 속도만 증가하며 다음 노드로 연결됩니다.',
      long_wake: '다음 적 무리까지 회전력을 유지합니다.',
      twice_swung: '지속 회전 공격은 메아리 대신 피해량이 증가합니다.',
    },
    afterRoute: afterRouteText(data, id, '피해량과 기동성을 추가로 강화하세요.'),
  };
}

function caster(data: GuideData): BuildNotes {
  const id: string = 'stormcaller';
  const lance: number = placeLevel(data, id, 'storm_lance');
  const twice: number = placeLevel(data, id, 'twice_told_bolt');
  const keystone: number = placeLevel(data, id, 'eye_of_the_storm');
  const lifeCut: string = percent(modShare(data, 'eye_of_the_storm', 'maxLife'));
  const bolt: string = skillName(data, 'storm_bolt');
  const [first = 0, second = 0] = bossLevels(data);
  return {
    id,
    ...buildName(id),
    mainSkill: null,
    forWho: '원거리에서 번개로 적을 처치하고 싶은 플레이어에게 추천합니다.',
    plays: [
      `폭풍술사는 ${pathName(data, 'storm')} 경로를 따릅니다. ${groupNeeds(data, 'staff')} 조건을 충족해야 대부분의 노드 효과가 적용됩니다. 다른 무기를 장착하면 번개 관련 노드의 생명력과 마나 효과는 유지되지만 피해량 보너스는 사라집니다. 첫 포인트로 ${bolt}을 습득하고 주력으로 사용하세요.`,
      `초반에 ${name(data, 'forked_bolt')}을 활성화하면 시전마다 더 많은 번개를 발사합니다. ${skillName(data, 'squall')}도 일찍 습득할 수 있습니다. 적 무리 속에서 사용하면 주변에 폭풍이 형성되어 다른 스킬을 시전하는 동안에도 범위 내 모든 적을 0.5초마다 공격합니다.`,
      `${lance}레벨의 ${name(data, 'storm_lance')}은 ${bolt}을 직선상의 모든 적을 동시에 공격하는 번개로 변경합니다. ${twice}레벨의 ${name(data, 'twice_told_bolt')}은 잠시 후 같은 방향으로 메아리 번개를 발사하는 두 번째 형태를 제공합니다. ${bolt}에는 한 번에 하나의 형태만 적용됩니다. 스킬 트리의 해당 노드 카드에서 선택하거나 스킬 바에서 마우스 오른쪽 버튼을 클릭하세요(모바일에서는 길게 누르기).`,
      `${keystone}레벨에는 ${name(data, 'eye_of_the_storm')}을 활성화합니다. 생명력이 ${lifeCut} 감소하는 대신 번개 피해량이 크게 증가합니다. ${placeLevel(data, id, 'standing_thunder')}레벨에는 ${skillName(data, 'standing_storm')}을 습득합니다. 적에게 접근당했을 때 주변에 폭풍을 일으켜 적중한 적마다 생명력을 회복합니다. 이후 ${name(data, 'static_step')}을 활성화하면 구르기의 재사용 대기시간이 줄고 이동 거리가 늘어납니다.`,
    ],
    lean: [
      `${bolt}은 시전마다 마나를 조금 소모합니다. 재사용 대기시간보다 마나 관리가 중요합니다. 성장 경로의 마나 증가 노드와 2번 키의 마나 물약을 활용하세요.`,
      `스킬에도 무기 피해량이 적용되므로 피해량이 높은 지팡이가 유리합니다. 초반에는 마나를 증가시키는 지팡이가 더 효과적입니다.`,
      `일렬로 접근하는 적 무리에는 ${name(data, 'storm_lance')}, 강력한 단일 적에게는 ${name(data, 'twice_told_bolt')}을 사용하세요. 언제든 비용 없이 전환할 수 있습니다.`,
    ],
    lookFor: [
      `추천 지팡이: ${weaponNames(groupWeapons(data, 'staff'))}. 마나 증가 효과가 있는 무기가 특히 유용합니다: ${weaponNames(manaWeapons(data))}.`,
      affixLine(data, 'brimming'),
      affixLine(data, 'clear'),
      affixLine(data, 'honed'),
      affixLine(data, 'hale'),
      affixLine(data, 'grounded'),
    ],
    avoid: [
      `지팡이가 아닌 무기는 피하세요. ${bolt}과 ${name(data, 'storm_lance')}의 변경 효과는 유지되지만 ${pathName(data, 'storm')}의 피해량 보너스와 ${name(data, 'twice_told_bolt')}의 변경 효과는 비활성화됩니다. 해당 효과는 스킬 트리에서 취소선으로 표시됩니다.`,
      '장비의 공격 속도 옵션은 피하세요. 주문 시전 속도에는 영향을 주지 않습니다.',
      `적 무리 한가운데 서 있지 마세요. ${name(data, 'storm_lance')}은 직선 공격이므로 뒤로 물러나 적들이 일렬로 접근하도록 유도하세요.`,
    ],
    legendaries: [
      { item: 'crown_of_the_struck_hour', changes: `${skillName(data, 'storm_bolt')}을 사용할 때마다 기존 번개와 첫 적중 대상에서 발동하는 ${skillName(data, 'forkline')}이 함께 발생합니다.` },
      { item: 'lantern_of_second_sounds', changes: '번개가 적 무리 깊숙이 도달하며 첫 번째 적이 아닌 마지막 적에게 가장 강한 피해를 줍니다.' },
      { item: 'rainmaker', changes: `${skillName(data, 'squall')}을 사용할 때마다 자신에게도 폭풍이 발생하여 함께 이동하며, 떠난 위치의 폭풍 범위도 더 오래 유지됩니다.` },
    ],
    chase: `${skillName(data, 'storm_bolt')}은 가장 자주 사용하는 주력 스킬이며 왕관을 착용하면 매번 ${skillName(data, 'forkline')}도 함께 발동합니다.`,
    strengths: [
      `한 방향에서 접근하는 적 무리에 강합니다. ${name(data, 'storm_lance')}은 직선상의 모든 적을 공격합니다.`,
      `빌드 완성 후 보스전에 강합니다. ${second}레벨 보스전 처치 속도 순위: ${bossSpeedRank(data, id, second)}.`,
    ],
    weakSpots: [
      '장기전에서는 마나가 부족해질 수 있습니다. 마나가 바닥나기 전에 물약을 사용하세요.',
      `적에게 붙잡히면 취약합니다. ${name(data, 'eye_of_the_storm')}을 활성화하면 생명력이 낮아집니다. 부주의한 플레이에서 ${first}레벨 보스전 승률은 ${percent(carelessBossShare(data, id, first))}였습니다.`,
      '사방에서 적에게 둘러싸이면 불리합니다. 벗어나 적을 한쪽으로 유도하세요.',
    ],
    thin: [],
    marks: {
      storm_storm_bolt: '첫 포인트로 습득하는 주력 스킬입니다.',
      storm_lance: '이곳에서 빌드가 본격적으로 시작됩니다.',
      eye_of_the_storm: `생명력 ${lifeCut}를 포기하는 대신 번개 피해량을 크게 높입니다.`,
      rolling_thunder: `이 빌드에서 사용하지 않는 ${skillName(data, 'thunderclap')}의 변경 노드입니다. 핵심 특성에 도달하기 위해 거쳐 갑니다.`,
      twice_told_bolt: `${bolt}의 두 번째 형태입니다. 이 노드 카드에서 사용할 형태를 선택하세요.`,
      standing_thunder: '주변에 폭풍을 일으키며 적중 시 생명력을 회복합니다.',
    },
    afterRoute: afterRouteText(data, id, '지팡이를 유지하며 번개 피해량과 마나를 추가로 강화하세요.'),
  };
}

function echoer(data: GuideData): BuildNotes {
  const id: string = 'echo-weaver';
  const echoes: number = placeLevel(data, id, 'twice_swung');
  const forked: number = placeLevel(data, id, 'forked');
  const keystone: number = placeLevel(data, id, 'twice_remembered');
  const brand: number = placeLevel(data, id, 'blade_static_brand');
  const fork: string = skillName(data, 'forkline');
  const field: string = skillName(data, 'static_field');
  const [first = 0, second = 0] = bossLevels(data);
  return {
    id,
    ...buildName(id),
    mainSkill: '주력 공격',
    forWho: '어떤 무기를 장착하든 공격을 두 번 적중시키고 싶은 플레이어에게 추천합니다.',
    plays: [
      `${pathName(data, 'echo')} 경로는 특정 무기나 속성에 제한되지 않으며 어떤 무기에도 적용됩니다. 첫 포인트로 ${field}을 습득하세요. 30초 동안 주변 공기를 충전하여 번개 피해량을 높이고 재사용 대기시간을 줄이며 마나를 회복합니다. 바로 다음의 ${name(data, 'first_echo')}은 모든 광역 스킬의 지속 시간과 피해량을 증가시킵니다.`,
      `${echoes}레벨의 ${name(data, 'twice_swung')}은 주력 공격을 두 번 발동시킵니다. 공격이 적중하고 잠시 후 메아리가 같은 방식으로 절반의 피해량을 가합니다. 주력 공격은 장착한 무기에 따라 달라집니다. 검과 중무기는 ${skillName(data, 'cleave')} 및 그 변형 스킬, 석궁은 ${skillName(data, 'quarrel')}, 지팡이는 ${skillName(data, 'storm_bolt')}입니다. 지속 회전 공격은 메아리가 발생하지 않는 대신 피해량이 증가합니다.`,
      `${forked}레벨의 ${name(data, 'forked')}은 주력 공격 적중 시 대상에게서 ${fork}이 발동하도록 합니다. ${keystone}레벨의 ${name(data, 'twice_remembered')}은 전체 피해량을 조금 낮추는 대신 광역 스킬의 범위와 지속 시간을 늘리고 ${skillName(data, 'held_breath')}의 재사용 대기시간을 줄입니다.`,
      `${brand}레벨에는 ${skillName(data, 'static_brand')}을 습득합니다. 처음 접촉한 적에게 표식을 남기며 해당 적을 다시 공격하면 표식이 폭발하여 주변의 모든 적에게 피해를 줍니다. 주력 공격이 두 번 적중하므로 표식이 빠르게 폭발합니다.`,
    ],
    lean: [
      '주력 공격 버튼을 누른 채 공격하세요. 메아리는 추가 소모 없이 다시 적중하며 적중할 때마다 연쇄 번개가 발동할 수 있으므로 다수의 적을 상대할 때 가장 강력합니다.',
      `적 무리에서 가장 큰 적에게 ${skillName(data, 'static_brand')}으로 표식을 남긴 뒤 공격하세요. 폭발이 주변 적에게도 피해를 줍니다.`,
      `성장 경로의 마지막 노드들은 ${fork}의 번개를 강화하는 ${pathName(data, 'storm')} 경로에 속합니다. 어떤 무기에서도 적용되지만 무기 피해량 보너스는 ${groupNeeds(data, 'staff')} 조건을 충족해야 적용됩니다.`,
    ],
    lookFor: [
      '현재 장착한 무기와 같은 종류의 더 강력한 무기를 선택하세요. 메아리 피해량에도 무기의 피해량이 반영됩니다.',
      affixLine(data, 'honed'),
      affixLine(data, 'keen'),
      affixLine(data, 'brimming'),
      affixLine(data, 'hale'),
      affixLine(data, 'vital'),
    ],
    avoid: [
      '전투마다 무기를 바꾸지 마세요. 모든 스킬은 어떤 무기로도 사용할 수 있지만 각 경로의 스킬은 해당 무기를 장착했을 때 더 강하며 무기 피해량 보너스도 해당 무기에만 적용됩니다.',
      `장기전에서 ${field}의 효과가 끊기지 않도록 지속 시간이 끝나기 전에 다시 사용하세요.`,
    ],
    legendaries: [
      { item: 'wirethread_gloves', changes: `메아리로 처치한 적에게서 ${skillName(data, 'forkline')}이 발동하여 연쇄적으로 적 무리를 처치할 수 있습니다.` },
      { item: 'lantern_of_second_sounds', changes: `${skillName(data, 'forkline')}의 연쇄 범위가 넓어지고 마지막 대상에게 가장 강한 피해를 줍니다.` },
      { item: 'crown_of_the_struck_hour', changes: `지팡이를 장착하면 ${skillName(data, 'storm_bolt')}을 사용할 때마다 ${skillName(data, 'forkline')}도 발동합니다.` },
    ],
    chase: '어떤 무기를 장착하든 메아리 자체를 강화하는 유일한 장비입니다.',
    strengths: [
      `빠른 사냥. ${second}레벨 도달 속도 순위: ${speedRank(data, id, second)}.`,
      `보스전에 강합니다. ${second}레벨 보스 처치 속도 순위: ${bossSpeedRank(data, id, second)}. 신중한 플레이에서 ${first}레벨 보스전 승률은 ${percent(steadyBossShare(data, id, first))}였습니다.`,
      '무기 선택이 자유롭습니다. 지팡이 대신 좋은 석궁을 획득하더라도 메아리 빌드의 효과는 유지됩니다.',
    ],
    weakSpots: [
      `마나 관리가 필요합니다. 스킬 사용 시 마나가 소모되며 ${field}의 지속 효과로 일부를 회복하고 부족한 마나는 물약으로 보충하세요.`,
      `초반 실수에 취약합니다. 부주의한 플레이에서 ${first}레벨 보스전 승률은 ${percent(carelessBossShare(data, id, first))}였습니다.`,
    ],
    thin: [
      '성능 측정에 사용된 시뮬레이션 플레이어는 특정 종류가 아니라 능력치를 가장 높이는 무기를 장착합니다. 따라서 측정값은 특정 무기가 아닌 성장 경로를 기준으로 합니다.',
    ],
    marks: {
      echo_forkline: `첫 포인트로 ${field}을 습득합니다.`,
      twice_swung: '이곳부터 주력 공격이 두 번 발동합니다.',
      forked: `주력 공격 적중 시마다 ${fork}이 발동할 수 있습니다.`,
      twice_remembered: '전체 피해량이 조금 감소하는 대신 광역 스킬의 범위와 지속 시간이 증가합니다.',
      blade_static_brand: '다시 공격하면 폭발하는 표식입니다.',
      thunder_in_the_bones: `이곳부터 ${pathName(data, 'storm')} 경로로 넘어가 ${fork}을 강화합니다. 해당 노드에는 지팡이가 필요합니다.`,
    },
    afterRoute: afterRouteText(data, id, '지팡이를 장착하고 번개 피해량과 마나를 추가로 강화하세요.'),
  };
}

function windrunner(data: GuideData): BuildNotes {
  const id: string = 'windrunner';
  const keystone: number = placeLevel(data, id, 'never_still');
  const armourCut: string = percent(modShare(data, 'never_still', 'armour'));
  const quarrel: string = skillName(data, 'quarrel');
  const [first = 0, second = 0] = bossLevels(data);
  return {
    id,
    ...buildName(id),
    mainSkill: skill(data, 'quarrel').name,
    forWho: 'For players who like to fight from range, step through the pack and shoot out of the shadow.',
    plays: [
      `The Nightshot walks ${pathName(data, 'wind')} with ${groupNeeds(data, 'crossbow')} in your hands, which turns ${skillName(data, 'cleave')} into ${quarrel}. Almost every place on the path answers only while you hold one. Your first point is ${skillName(data, 'ghost_wave')}: a pale wave that rolls through the whole line.`,
      `${name(data, 'shadow_veil')} comes at level ${placeLevel(data, id, 'shadow_veil')}: after every roll your shots hit harder and pierce one more enemy for three seconds. At level ${placeLevel(data, id, 'slip_through')} ${name(data, 'slip_through')} turns your roll into a step through the shadow to where you aim, and it veils you like a roll.`,
      `${skillName(data, 'umbra')} comes at level ${placeLevel(data, id, 'wind_umbra')}: a shadow around you in which enemies deal less damage. At level ${keystone} you take ${name(data, 'never_still')}: faster attacks, faster feet and shorter waits on your movement, and ${armourCut} less armour.`,
      `At level ${placeLevel(data, id, 'fanned_shot')} ${name(data, 'fanned_shot')} turns ${quarrel} into a fan of bolts across the way ahead, and at level ${placeLevel(data, id, 'heavy_shot')} ${name(data, 'heavy_shot')} gives it a second form: hold it and let go of one heavy bolt. ${quarrel} uses one at a time: choose which on that place's card on the Skill Tree, or right-click the skill on your bar (hold it on a phone).`,
    ],
    lean: [
      `Roll, then shoot. ${skillName(data, 'quarrel')} is strongest in the three seconds after a roll or a step, so move often and fire right after.`,
      `Open with ${skillName(data, 'ghost_wave')} down the line of a pack, and drop ${skillName(data, 'umbra')} when they reach you.`,
    ],
    lookFor: [
      `A crossbow: ${weaponNames(groupWeapons(data, 'crossbow'))}.`,
      affixLine(data, 'quick'),
      affixLine(data, 'honed'),
      affixLine(data, 'hale'),
    ],
    avoid: [
      `Any weapon that is not a crossbow. Without one ${quarrel} is ${skillName(data, 'cleave')} again, and ${pathName(data, 'wind')} keeps its life, its speed, ${skillName(data, 'ghost_wave')} and ${skillName(data, 'umbra')} but none of the damage it gives your shots.`,
      'Standing still. The Veil only works after you move.',
      'Armour to make up for the keystone. Life does more for you.',
    ],
    legendaries: [
      { item: 'quietshot', changes: 'A roll before you shoot is worth more than any line on your gear, and one bolt goes through a whole line of enemies.' },
      { item: 'nightjar_gloves', changes: `Each roll turns the next shots into a fan of three bolts, so a roll into a pack is an attack.` },
      { item: 'longsight_coat', changes: 'You shoot from much further back, and whatever reaches you is thrown away again.' },
      { item: 'mist_treader_boots', changes: `You roll more often, and each roll leaves an ${skillName(data, 'downdraught')} behind. Any build can wear them; this one rolls most.` },
    ],
    chase: 'It is a weapon, and the other pieces all build on the roll it rewards. You can wear three legendaries at once, so with all three Quietshot pieces, leave the boots off.',
    strengths: [
      `Getting going. It was ${speedRank(data, id, first)} build to reach level ${first}.`,
      'Getting out of trouble. No build moves as much or as often.',
      `The boss, once it is grown. Played steadily it won ${percent(steadyBossShare(data, id, second))} of its fights at level ${second}.`,
    ],
    weakSpots: [
      `The boss at level ${first}. Played steadily it won ${percent(steadyBossShare(data, id, first))} of its fights there. Get a few more levels before you go.`,
      'Fights you cannot step out of. If you are held in place, your low armour shows.',
    ],
    thin: [],
    marks: {
      wind_ghost_wave: 'Your first point: a wave down the line of a pack.',
      shadow_veil: 'Every roll now makes your next shots stronger.',
      slip_through: 'Your roll now goes where you aim.',
      never_still: `Faster at everything, and ${armourCut} less armour.`,
      fanned_shot: `${quarrel} looses a fan of bolts.`,
      heavy_shot: `A second form for ${quarrel}. Choose which one it uses on this place's card.`,
    },
    afterRoute: afterRouteText(data, id, 'More life from the stone path: the right answer to a build that gave up its armour.'),
  };
}

export function buildNotes(data: GuideData): readonly BuildNotes[] {
  return [caster(data), tank(data), whirlwind(data), windrunner(data), echoer(data)];
}

export const BUILD_NOTES: readonly BuildNotes[] = buildNotes(guideData());
