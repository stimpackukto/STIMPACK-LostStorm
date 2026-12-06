import type { UnvoicedReason } from '../backend/voice-protocol.ts';

export const UNVOICED_NOTES: Readonly<Record<UnvoicedReason, string>> = {
  guest: '은신처에서 음성으로 대사를 재생하려면 로그인하세요.',
  level: '5레벨부터 대사가 음성으로 재생됩니다. 그전에는 텍스트로 표시됩니다.',
  daily: '오늘의 음성 대사 60회 한도를 모두 사용했습니다. 내일까지 텍스트로 표시됩니다.',
  budget: '다음 달까지 음성 대사 재생이 중단됩니다. 대사는 텍스트로 표시됩니다.',
};

export interface UnvoicedNotes {
  note(reason: UnvoicedReason): string | null;
}

export function createUnvoicedNotes(): UnvoicedNotes {
  const told: Set<UnvoicedReason> = new Set<UnvoicedReason>();
  return {
    note(reason: UnvoicedReason): string | null {
      if (told.has(reason)) return null;
      told.add(reason);
      return UNVOICED_NOTES[reason];
    },
  };
}
