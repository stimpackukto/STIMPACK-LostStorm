import assert from 'node:assert/strict';
import { test } from 'node:test';
import { must, worldIn } from '../../test/support.ts';
import { loadContent } from '../../sim/content/content.ts';
import type { Content } from '../../sim/content/types.ts';
import type { World } from '../../sim/world/types.ts';
import { choosePick, chooseLevel, dangerText, firstPick, rewardText, shapedLine, tableView, togglePin } from './run-table-model.ts';
import type { ConditionRow, TablePick, TableView } from './run-table-model.ts';

const content: Content = loadContent();

function table(gold: number, reached: readonly string[] = ['under_hall', 'under_hall_2'], from: Content = content): World {
  const world: World = worldIn(from, from.world.town, 3);
  world.player.waypoints.push(...reached);
  world.player.gold = gold;
  world.service = { kind: 'descent', owner: 'descent_table', anchor: { x: 0, z: 0 } };
  return world;
}

function row(view: TableView, id: string): ConditionRow {
  return must(view.conditions.find((entry: ConditionRow): boolean => entry.id === id), id);
}

void test('the table opens on the deepest level reached with nothing pinned', (): void => {
  const world: World = table(1000);
  const pick: TablePick = firstPick(world);
  assert.equal(pick.zone, 'under_hall_2');
  assert.deepEqual(pick.pins, []);
  const view: TableView = tableView(world, pick);
  assert.deepEqual(view.levels.map((level): string => level.id), ['under_hall', 'under_hall_2']);
  assert.equal(view.levels.find((level): boolean => level.chosen)?.id, 'under_hall_2');
  assert.equal(view.price, 0);
  assert.equal(view.setOut.note, '추가 조건 없음: 일반 던전');
  assert.notEqual(view.setOut.command, null);
  assert.equal(view.again.command, null);
});

void test('with no level reached there is nothing to set out to', (): void => {
  const world: World = table(1000, []);
  const view: TableView = tableView(world, firstPick(world));
  assert.equal(view.levels.length, 0);
  assert.equal(view.setOut.command, null);
  assert.equal(view.setOut.note, '아직 입장 가능한 지역이 없습니다.');
});

void test('three pins at most, each priced, with the totals and a set out command', (): void => {
  const world: World = table(100000);
  let pick: TablePick = { zone: 'under_hall', pins: [] };
  for (const id of ['marked', 'crowded', 'volatile']) pick = togglePin(world, pick, id);
  assert.equal(togglePin(world, pick, 'swift'), pick);
  const view: TableView = tableView(world, pick);
  assert.equal(view.pinsLeft, 0);
  assert.equal(row(view, 'swift').open, false);
  assert.equal(row(view, 'marked').pinned, true);
  const sum: number = ['marked', 'crowded', 'volatile'].reduce((total: number, id: string): number => total + row(view, id).price, 0);
  assert.equal(view.price, sum);
  assert.match(view.reward, /경험치/);
  assert.match(view.danger, /^위험도 \+\d+%$/);
  assert.equal(view.setOut.label, `출발 · ${view.price} 골드`);
  assert.deepEqual(view.setOut.command, { type: 'set_out', setup: { zone: 'under_hall', pins: pick.pins } });
  const unpinned: TablePick = togglePin(world, pick, 'crowded');
  assert.equal(unpinned.pins.length, 2);
});

void test('not enough gold keeps the button but sends nothing and says why', (): void => {
  const world: World = table(5);
  const pick: TablePick = togglePin(world, { zone: 'under_hall', pins: [] }, 'marked');
  const view: TableView = tableView(world, pick);
  assert.equal(view.setOut.command, null);
  assert.equal(view.setOut.short, true);
  assert.equal(view.setOut.note, `${view.price - 5} 골드 부족`);
});

void test('one kind asks for a kind the level holds, and a level change drops a kind it does not hold', (): void => {
  const world: World = table(100000);
  let pick: TablePick = togglePin(world, { zone: 'under_hall', pins: [] }, 'one_kind');
  const kinds = row(tableView(world, pick), 'one_kind').kinds;
  assert.ok(kinds.length > 1);
  assert.equal(kinds.filter((chip): boolean => chip.chosen).length, 1);
  const second: string = must(kinds[1], 'second kind').id;
  pick = choosePick(pick, 'one_kind', second);
  assert.equal(row(tableView(world, pick), 'one_kind').kinds.find((chip): boolean => chip.chosen)?.id, second);
  const moved: TablePick = chooseLevel(world, pick, 'under_hall_2');
  const held: boolean = row(tableView(world, moved), 'one_kind').kinds.some((chip): boolean => chip.id === second);
  assert.equal(moved.pins[0]?.pick, held ? second : null);
  assert.equal(chooseLevel(world, pick, 'lava_depths'), pick);
});

void test('one family offers the families the level holds, and none where the level holds none', (): void => {
  const world: World = table(100000, ['under_hall', 'lava_depths']);
  const pick: TablePick = togglePin(world, { zone: 'under_hall', pins: [] }, 'one_family');
  const chips = row(tableView(world, pick), 'one_family').kinds;
  assert.deepEqual(chips.map((chip): string => chip.name), ['수많은 다리', '털과 송곳니', '부패와 점액', '메아리', '되살아난 자들', '비늘과 독침']);
  assert.equal(chips.find((chip): boolean => chip.chosen)?.id, 'many_legs');
  assert.equal(row(tableView(world, pick), 'one_kind').open, false);
  const lavaPick: TablePick = togglePin(world, { zone: 'lava_depths', pins: [] }, 'one_family');
  const lavaFamily: ConditionRow = row(tableView(world, lavaPick), 'one_family');
  assert.equal(lavaFamily.open, true);
  assert.deepEqual(lavaFamily.kinds.map((chip): string => chip.name), ['임프와 잿불']);
  const bare: TableView = tableView(table(100000, ['lava_depths'], { ...content, runTable: { ...content.runTable, families: [] } }), { zone: 'lava_depths', pins: [] });
  assert.equal(row(bare, 'one_family').open, false);
  assert.equal(row(bare, 'one_family').danger, '이 지역에서 선택할 대상이 없습니다.');
  const unpicked: TableView = tableView(world, { zone: 'under_hall', pins: [{ condition: 'one_family', pick: null }] });
  assert.equal(unpicked.setOut.command, null);
  assert.equal(unpicked.setOut.note, '다음 조건의 대상을 선택하세요: 단일 계열');
  world.run.active = { zone: 'under_hall', pins: [{ condition: 'one_family', pick: 'many_legs' }] };
  assert.equal(shapedLine(world, 'under_hall'), '추가 조건 · 단일 계열: 수많은 다리');
});

void test('a pin that only rolls deeper is closed on a shallower level and dropped on moving there', (): void => {
  const world: World = table(100000);
  const shallow: TableView = tableView(world, { zone: 'under_hall', pins: [] });
  assert.equal(row(shallow, 'stormlit').open, false);
  assert.equal(row(shallow, 'stormlit').danger, '최소 레벨 14');
  assert.deepEqual(togglePin(world, { zone: 'under_hall', pins: [] }, 'stormlit'), { zone: 'under_hall', pins: [] });
  const deep: TablePick = togglePin(world, { zone: 'under_hall_2', pins: [] }, 'stormlit');
  assert.equal(deep.pins.length, 1);
  assert.equal(row(tableView(world, deep), 'rimebound').danger, '동시 선택 불가: 폭풍에 빛나는 무리');
  assert.deepEqual(chooseLevel(world, deep, 'under_hall').pins, []);
});

void test('a condition that clashes with a pinned one is closed, says why, and cannot be pinned', (): void => {
  const world: World = table(100000);
  const pick: TablePick = togglePin(world, firstPick(world), 'crowded');
  assert.equal(togglePin(world, pick, 'hardened'), pick);
  const view: TableView = tableView(world, pick);
  assert.equal(row(view, 'hardened').open, false);
  assert.equal(row(view, 'hardened').danger, '동시 선택 불가: 밀집');
  assert.equal(row(view, 'swift').open, true);
  assert.equal(tableView(world, togglePin(world, pick, 'crowded')).conditions.find((entry: ConditionRow): boolean => entry.id === 'hardened')?.open, true);
});

void test('again repeats the last setup for its price', (): void => {
  const world: World = table(100000);
  const setup = { zone: 'under_hall', pins: [{ condition: 'swift', pick: null }] };
  world.run.last = setup;
  const view: TableView = tableView(world, firstPick(world));
  assert.deepEqual(firstPick(world), { zone: 'under_hall', pins: setup.pins });
  assert.deepEqual(view.again.command, { type: 'set_out', setup });
  assert.match(view.again.label, /^다시 입장 · \d+ 골드$/);
  assert.equal(view.again.note, `${must(content.zones.get('under_hall'), 'zone').name}: 날쌘 무리`);
});

void test('the words for rewards, danger and the in-level line', (): void => {
  assert.equal(rewardText({ xp: 0.2, gold: 0.2, items: 0.2, rarity: 0.08 }), '경험치, 골드 및 아이템 +20%, 드롭의 8%가 마법 등급 이상');
  assert.equal(rewardText({ xp: 0.1, gold: 0.2, items: 0, rarity: 0 }), '경험치 +10%, 골드 +20%, 아이템 +0%');
  assert.equal(dangerText(0), '추가 위험 없음');
  assert.equal(dangerText(0.35), '위험도 +35%');
  const world: World = table(0);
  assert.equal(shapedLine(world, 'under_hall'), null);
  world.run.active = { zone: 'under_hall', pins: [{ condition: 'marked', pick: null }, { condition: 'one_kind', pick: must(content.monsters.get('cave_crawler') ?? [...content.monsters.values()][0], 'monster').id }] };
  assert.match(shapedLine(world, 'under_hall') ?? '', /^추가 조건 · 특수 무리 · 단일 종류: /);
  assert.equal(shapedLine(world, 'under_hall_2'), null);
});
