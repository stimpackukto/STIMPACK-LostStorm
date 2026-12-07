import type { SaveData } from '../../sim/save.ts';
import type { CloudCopy, CloudState } from './api.ts';
import type { SyncRecord } from './sync-record.ts';

export type Side = 'local' | 'cloud';

export interface Decision {
  readonly side: Side;
  readonly reason: string;
}

export type LoadDecision = Decision | { readonly side: 'none' };

export interface LoadInput {
  readonly local: SaveData | null;
  readonly record: SyncRecord | null;
  readonly cloud: CloudState;
}

export interface ConflictInput {
  readonly local: SaveData;
  readonly current: CloudState;
  readonly overwriteCloud: boolean;
}

export function describe(save: SaveData): string {
  return `레벨 ${save.level}, 경험치 ${Math.floor(save.xp)}, 플레이 ${Math.floor(save.tally.played)}초`;
}

export function compareProgress(left: SaveData, right: SaveData): number {
  if (left.level !== right.level) return left.level - right.level;
  if (left.xp !== right.xp) return left.xp - right.xp;
  return left.tally.played - right.tally.played;
}

function timeOf(text: string | null): number {
  const parsed: number = text === null ? Number.NaN : Date.parse(text);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function diverged(local: SaveData, cloud: CloudCopy, record: SyncRecord | null): Decision {
  const ahead: number = compareProgress(local, cloud.save);
  if (ahead > 0) return { side: 'local', reason: `이 기기(${describe(local)})의 진행 상황이 클라우드 사본(${describe(cloud.save)})보다 앞섭니다` };
  if (ahead < 0) return { side: 'cloud', reason: `클라우드 사본(${describe(cloud.save)})의 진행 상황이 이 기기(${describe(local)})보다 앞섭니다` };
  const localLater: boolean = timeOf(record?.savedAt ?? null) > timeOf(cloud.updatedAt);
  return localLater ? { side: 'local', reason: `두 사본의 진행 상황이 동일합니다(${describe(local)}). 이 기기에서 마지막으로 저장했습니다` } : { side: 'cloud', reason: `두 사본의 진행 상황이 동일합니다(${describe(local)}). 클라우드에서 마지막으로 저장했습니다` };
}

export function chooseOnLoad(input: LoadInput): LoadDecision {
  const { local, record, cloud } = input;
  if (record?.overwriteCloud === true) return local === null ? { side: 'none' } : { side: 'local', reason: '이 기기의 초기화가 아직 클라우드에 반영되지 않았습니다' };
  if (cloud.save === null) return local === null ? { side: 'none' } : { side: 'local', reason: '클라우드에 저장 데이터가 없습니다' };
  if (local === null) return { side: 'cloud', reason: '이 기기에 저장 데이터가 없습니다' };
  const known: number = record?.revision ?? 0;
  if (cloud.revision === known && record !== null) return { side: 'local', reason: '이 기기와 클라우드의 저장 데이터가 동기화되어 있습니다' };
  if (cloud.revision > known && record !== null && !record.pending) return { side: 'cloud', reason: '클라우드에 더 최신 버전이 있으며 이 기기에 미동기화 변경 사항이 없습니다' };
  return diverged(local, cloud, record);
}

export function chooseOnConflict(input: ConflictInput): Decision {
  const { local, current, overwriteCloud } = input;
  if (overwriteCloud) return { side: 'local', reason: '이 기기의 초기화가 아직 클라우드에 반영되지 않았습니다' };
  if (current.save === null) return { side: 'local', reason: '클라우드 사본이 삭제되었습니다' };
  const ahead: number = compareProgress(local, current.save);
  if (ahead > 0) return { side: 'local', reason: `이 기기(${describe(local)})의 진행 상황이 클라우드 사본(${describe(current.save)})보다 앞섭니다` };
  if (ahead === 0) return { side: 'local', reason: `두 사본의 진행 상황이 동일합니다(${describe(local)})` };
  return { side: 'cloud', reason: `클라우드 사본(${describe(current.save)})의 진행 상황이 이 기기(${describe(local)})보다 앞섭니다` };
}
