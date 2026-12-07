import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { DESK_WORDS } from '../../sim/content/hints.ts';
import { alternate, openWith, promptText, use } from './prompts.ts';

void test('a prompt says click on a desk and tap on a phone', (): void => {
  assert.equal(promptText(false, use('장착'), alternate('버리기')), '클릭: 장착 · 우클릭: 버리기');
  assert.equal(promptText(true, use('장착'), alternate('버리기')), '터치: 장착');
  assert.equal(promptText(true, use('닫기')), '터치: 닫기');
  assert.equal(promptText(false, use('닫기', 'Enter')), '클릭 또는 Enter 키: 닫기');
  assert.equal(promptText(true, use('닫기', 'Enter')), '터치: 닫기');
});

void test('opening a panel names the bound key on a desk and the top bar on a phone', (): void => {
  assert.equal(openWith(false, '지도', 'M'), 'M 키로 지도 열기');
  assert.equal(openWith(true, '지도', 'M'), '상단 메뉴에서 지도 열기');
  assert.ok(!DESK_WORDS.test(openWith(true, '지도', 'M')));
});

void test('no screen writes a click or tap prompt of its own', (): void => {
  const folders: readonly string[] = ['src/hud', 'src/opening', 'src/mobile'];
  for (const folder of folders) {
    for (const name of readdirSync(folder).filter((file: string): boolean => file.endsWith('.ts') && !file.endsWith('.test.ts') && file !== 'prompts.ts')) {
      const source: string = readFileSync(`${folder}/${name}`, 'utf8');
      assert.ok(!/['`"](Click|Tap|Right click) (or|to|the|an?)\b/.test(source), `${folder}/${name} writes its own click or tap prompt`);
    }
  }
});
