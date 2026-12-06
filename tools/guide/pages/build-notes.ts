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
    forWho: 'For players who want to spin through a pack, drag it under and drink from the fight without stopping.',
    plays: [
      `The Maelstrom walks ${pathName(data, 'blade')} with ${groupNeeds(data, 'blade')} in your hands: the spin and the skills around it are stronger while you hold one. At level ${whirl} ${name(data, 'whirling_cleave')} turns ${skillName(data, 'cleave')} into a full turn that strikes everything around you. At level ${endless} ${name(data, 'endless_turn')} turns that into the ${wheel}: hold it and you keep turning while you run.`,
      `Every enemy the ${wheel} strikes builds momentum: you turn faster, reach wider and nothing knocks you off your feet. ${name(data, 'millstone')}, right after, lets the momentum climb higher and more than doubles the share of its damage that comes back as life, so spinning through a pack keeps you standing.`,
      `At level ${undertow} you learn ${skillName(data, 'downdraught')}: a whirlpool where you aim that drags the pack together, so one turn strikes all of it.`,
      `At level ${riptide} your roll becomes ${skillName(data, 'dodge_roll_riptide')}: a longer roll that leaves a rip current where you land and drags the pack in after you. At level ${race} you learn ${skillName(data, 'millrace')}: let go of the ${wheel} and throw its momentum out as one wave that crashes through the pack, harder, wider and farther the more you held, and stuns everything it strikes for longer the more you held. Throw it into the pack, then spin through it while it stands still. From then on every four enemies the ${wheel} strikes put a charge back in each flask.`,
      `${name(data, 'long_wake')} at level ${wake} holds your momentum longer after the last hit, so it carries from one pack to the next. It sits past ${name(data, 'racing_cloud')}, a crossbow place: with a blade that one gives only its movement speed, and the route takes it for what lies beyond.`,
      `At level ${echoes} the route crosses into ${pathName(data, 'echo')} for ${name(data, 'twice_swung')}. A held spin does not echo; it hits harder instead, every turn.`,
    ],
    lean: [
      `The ${wheel} is the button you hold. Each hit gives back a little mana and turning through empty air only spends it, so keep it turning through enemies, not between them.`,
      `Because it swings your weapon, your weapon's damage is most of your damage. Every place on the route that says "weapon skills", "Damage" or "Attack Speed" makes each turn hit harder or come sooner.`,
      `${millwheel}, a legendary blade, makes ${skillName(data, 'cleave')} the ${wheel} by itself, long before ${name(data, 'endless_turn')}. It is a blade, so every place on ${pathName(data, 'blade')} still counts with it in hand.`,
    ],
    lookFor: [
      `A blade with more damage that does not swing slower: ${weaponNames(groupWeapons(data, 'blade'))}. Read the damage range first.`,
      affixLine(data, 'quick'),
      affixLine(data, 'honed'),
      affixLine(data, 'fleet'),
      affixLine(data, 'hale'),
      affixLine(data, 'jagged'),
    ],
    avoid: [
      `Any weapon that is not a blade. With a heavy weapon, a staff or a crossbow, ${skillName(data, 'cleave')} stops turning, the ${wheel} is gone, and ${pathName(data, 'blade')} keeps ${skillName(data, 'downdraught')}, ${skillName(data, 'millrace')}, its life and its speed but none of its weapon damage.`,
      'Stopping. Momentum fades a moment after the last hit, and a turn that starts cold is a slow one.',
    ],
    legendaries: [
      { item: 'the_millwheel', changes: `${skillName(data, 'cleave')} becomes a spin you hold while you run, so you never stop to swing.` },
      { item: 'gyre_stitched_breeches', changes: `The spin drags the pack into it, and every third turn throws a ${skillName(data, 'thunderclap')} from the middle.` },
      { item: 'grinders_bracers', changes: 'The more enemies you are cutting, the faster and harder you hit.' },
    ],
    chase: `The other two work with ${skillName(data, 'cleave_whirl')} too, but the Millwheel is the spin they were made for: it never ends while you hold it.`,
    strengths: [
      'Crowds. Every turn hits everything around you, and the more it hits the faster it turns.',
      `Levelling. It was ${speedRank(data, id, second)} build to reach level ${second}.`,
      'Moving. You keep turning while you run, so the pack and the next one are one fight.',
      `The boss, once it is grown. At level ${top} it won ${percent(steadyBossShare(data, id, top))} of its fights played steadily, with ${percent(steadyBossLife(data, id, top))} of its life left on average.`,
    ],
    weakSpots: [
      `The boss early on. At level ${first} it won ${percent(steadyBossShare(data, id, first))} of its fights played steadily and ${percent(carelessBossShare(data, id, first))} played carelessly: the boss is one enemy, and a turn made for crowds builds little momentum on one.`,
      `Mistakes. There is little between you and the blow: played carelessly it ${deathWords(carelessDeaths(data, id))}.`,
    ],
    thin: [],
    marks: {
      heavy_hands: 'The single biggest damage place early.',
      whirling_cleave: 'The build starts here.',
      endless_turn: `Your turn becomes the ${wheel}.`,
      millstone: 'More momentum, and more of its damage back as life.',
      blade_millrace: `Let go of the ${wheel} and spend its momentum in one wave that stuns the pack.`,
      racing_cloud: 'A crossbow place: with a blade it gives only its movement speed. It leads to the next one.',
      long_wake: 'Momentum that lasts from one pack to the next.',
      twice_swung: 'The held spin does not echo: it hits harder instead.',
    },
    afterRoute: afterRouteText(data, id, 'More damage and more ways to move.'),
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
    forWho: 'For players who want to fight from a distance and let the lightning do the work.',
    plays: [
      `The Stormcaller walks ${pathName(data, 'storm')} with ${groupNeeds(data, 'staff')} in your hands. Nearly every place on the path answers only while you hold one; with any other weapon its lightning places keep their life and mana and lose their damage. Your first point is ${bolt}, and from then on it is the button you press.`,
      `${name(data, 'forked_bolt')} soon makes each cast throw more bolts, and ${skillName(data, 'squall')} comes early too: step into the pack and it forms around you, striking everything under it every half second while you keep casting.`,
      `At level ${lance} ${name(data, 'storm_lance')} changes ${bolt}: one straight line of lightning that hits everything along it at once. At level ${twice} ${name(data, 'twice_told_bolt')} gives it a second form, a bolt whose echo flies the same way a moment later. ${bolt} uses one of them at a time: choose which on that place's card on the Skill Tree, or right-click the skill on your bar (hold it on a phone).`,
      `At level ${keystone} you take ${name(data, 'eye_of_the_storm')}. It costs ${lifeCut} of your life and makes your lightning far stronger. ${skillName(data, 'standing_storm')} comes at level ${placeLevel(data, id, 'standing_thunder')}: a storm around you that heals you for every enemy it strikes, for the moments the pack does reach you. ${name(data, 'static_step')} follows, so your roll comes back sooner and carries you further.`,
    ],
    lean: [
      `${bolt} costs a little mana every cast. Mana is your limit, not waiting. The places on the route that add mana are there for this, and so is the mana flask on 2.`,
      `Your skills still add your weapon's damage, so a staff with more damage helps. A staff that adds mana helps more early on.`,
      `Take ${name(data, 'storm_lance')} for packs that come at you in a line, and ${name(data, 'twice_told_bolt')} for a single big enemy. You can switch between them whenever you like, for nothing.`,
    ],
    lookFor: [
      `A staff: ${weaponNames(groupWeapons(data, 'staff'))}. The ones that add mana help most: ${weaponNames(manaWeapons(data))}.`,
      affixLine(data, 'brimming'),
      affixLine(data, 'clear'),
      affixLine(data, 'honed'),
      affixLine(data, 'hale'),
      affixLine(data, 'grounded'),
    ],
    avoid: [
      `Any weapon that is not a staff. ${bolt} still casts, and ${name(data, 'storm_lance')} still changes it, but ${pathName(data, 'storm')} stops adding its damage, ${name(data, 'twice_told_bolt')} stops changing it, and the Skill Tree shows those lines struck through.`,
      'Attack speed on gear. Your spells do not cast faster for it.',
      `Standing in the pack. ${name(data, 'storm_lance')} is a line: step back so the enemies come at you along it.`,
    ],
    legendaries: [
      { item: 'crown_of_the_struck_hour', changes: `Every ${skillName(data, 'storm_bolt')} becomes two: the bolt, and a ${skillName(data, 'forkline')} from the first enemy it hits.` },
      { item: 'lantern_of_second_sounds', changes: 'Lightning reaches deeper into a pack and lands its hardest blow on the last enemy, not the first.' },
      { item: 'rainmaker', changes: `Every ${skillName(data, 'squall')} you drop breaks over you as well, so the storm comes with you, and every area you leave lasts longer.` },
    ],
    chase: `${skillName(data, 'storm_bolt')} is the button you press most, and the Crown turns every one of them into a ${skillName(data, 'forkline')} as well.`,
    strengths: [
      `Packs that come at you from one side. ${name(data, 'storm_lance')} hits the whole line.`,
      `The boss once the build comes together. At level ${second} it was ${bossSpeedRank(data, id, second)} build to win.`,
    ],
    weakSpots: [
      'Running out of mana in a long fight. Drink the mana flask before you are empty, not after.',
      `Being caught. With ${name(data, 'eye_of_the_storm')} taken you have little life. Played carelessly it won ${percent(carelessBossShare(data, id, first))} of its fights with the boss at level ${first}.`,
      'Enemies all around you at once. Step out so they are on one side again.',
    ],
    thin: [],
    marks: {
      storm_storm_bolt: 'Your first point, and your main skill from now on.',
      storm_lance: 'The build starts here.',
      eye_of_the_storm: `This is where you give up ${lifeCut} of your life for a lot more lightning damage.`,
      rolling_thunder: `This one changes ${skillName(data, 'thunderclap')}, which this build does not have. The route passes through it on the way to the keystone.`,
      twice_told_bolt: `A second form for ${bolt}. Choose which one it uses on this place's card.`,
      standing_thunder: 'A storm around you that heals you while it strikes.',
    },
    afterRoute: afterRouteText(data, id, 'More lightning and more mana, all still on the staff.'),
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
    mainSkill: 'your main attack',
    forWho: 'For players who want every blow to land twice, whatever they hold.',
    plays: [
      `${pathName(data, 'echo')} asks for no weapon and has no element: it follows whatever you hold. Your first point is ${field}, charged air around you for half a minute that makes your lightning hit harder and come sooner and gives mana back, and ${name(data, 'first_echo')} right after makes every area skill last longer and hit harder.`,
      `At level ${echoes} ${name(data, 'twice_swung')} makes your main attack happen twice: a moment after it lands, its echo strikes the same way again for half the damage. Your main attack is whatever your weapon makes of it: ${skillName(data, 'cleave')} and its turns with a blade or a heavy weapon, ${skillName(data, 'quarrel')} with a crossbow, ${skillName(data, 'storm_bolt')} with a staff. A held spin does not echo; it hits harder instead.`,
      `At level ${forked} ${name(data, 'forked')} lets each hit of your main attack throw a ${fork} from the enemy it struck. At level ${keystone} ${name(data, 'twice_remembered')} trades a little damage on everything for bigger, longer area skills and a shorter wait on ${skillName(data, 'held_breath')}.`,
      `${skillName(data, 'static_brand')} comes at level ${brand}: it marks the first enemy it touches, and your next hit on that enemy bursts the mark over everything around it. With your main attack striking twice, a mark rarely waits long.`,
    ],
    lean: [
      'Your main attack is the button you hold. Every echo hits again for free, and every hit can throw a Forkline, so a crowd is where the build is strongest.',
      `Brand the biggest enemy in a pack with ${skillName(data, 'static_brand')}, then strike it: the burst catches the rest.`,
      `This route's last places come from ${pathName(data, 'storm')}, for ${fork}'s lightning. They work with any weapon; their weapon damage lines answer only to ${groupNeeds(data, 'staff')}.`,
    ],
    lookFor: [
      'A better weapon of the kind you already hold. The echo copies its damage.',
      affixLine(data, 'honed'),
      affixLine(data, 'keen'),
      affixLine(data, 'brimming'),
      affixLine(data, 'hale'),
      affixLine(data, 'vital'),
    ],
    avoid: [
      'Changing weapons for every fight. Every skill works with any weapon, but each arm\'s skills are stronger with their own, and its weapon damage lines answer only to it.',
      `Letting ${field} lapse in a long fight. Raise it again before its fuse runs out.`,
    ],
    legendaries: [
      { item: 'wirethread_gloves', changes: `An enemy your echo kills throws a ${skillName(data, 'forkline')}, so a pack that starts dying keeps dying.` },
      { item: 'lantern_of_second_sounds', changes: `Every ${skillName(data, 'forkline')} you throw jumps further and hits hardest at the end of its chain.` },
      { item: 'crown_of_the_struck_hour', changes: `With a staff in hand, each ${skillName(data, 'storm_bolt')} also splits into a ${skillName(data, 'forkline')}.` },
    ],
    chase: 'They are the one piece that answers the echo itself, whatever weapon you hold.',
    strengths: [
      `Clearing. It was ${speedRank(data, id, second)} build to reach level ${second}.`,
      `The boss. At level ${second} it was ${bossSpeedRank(data, id, second)} build to win, and played steadily it won ${percent(steadyBossShare(data, id, first))} of its fights at level ${first}.`,
      'Any weapon. If the next good drop is a crossbow instead of a staff, the Echo keeps working.',
    ],
    weakSpots: [
      `Mana. Every skill costs it; ${field} gives some back while it stands, and the mana flask covers the rest.`,
      `Mistakes at the start. Played carelessly it won ${percent(carelessBossShare(data, id, first))} of its fights with the boss at level ${first}.`,
    ],
    thin: [
      'The simulated player that made the numbers on this page wears whichever weapon raises its numbers most, not one kind, so the numbers are for the route, not for one weapon.',
    ],
    marks: {
      echo_forkline: `Your first point: ${field}.`,
      twice_swung: 'Your main attack happens twice from here.',
      forked: `Every hit of your main attack can throw a ${fork}.`,
      twice_remembered: 'Bigger, longer area skills for a little less damage on everything.',
      blade_static_brand: 'A mark that bursts when you hit it again.',
      thunder_in_the_bones: `From here the route turns to ${pathName(data, 'storm')}, which makes ${fork} stronger. These places need a staff.`,
    },
    afterRoute: afterRouteText(data, id, 'More lightning and more mana, for a staff in hand.'),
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
