/**
 * hubApi.js — ProjectDaily 허브(/ProjectDaily/)가 이 게임 카드를 그릴 때 쓰는 모듈. DOM은 건드리지 않는다.
 * 허브는 이 게임의 저장 형식을 모른다 — 카드 정보 · 오늘 상태 · 달력 · 통계 · 공유 문구를 전부 여기서 받는다.
 * 계산은 게임 통계창과 같은 것(storage · share)을 그대로 쓴다.
 *
 * 모든 게임이 같은 모양: meta · statsKey · status · calendar · stats · calendarShareText · todayShareText
 */
import { dateStrKST } from './daily/dateUtil.js';
import { summarize, loadProgress, loadStats, STATS_KEY, distBucketsFor, maxGuessesFor } from './daily/storage.js';
import { buildCalendarShareText, buildShareText } from './daily/share.js';

const DESC = {
  standard: `3단 · 추측 ${maxGuessesFor('standard')}번`,
  extended: `3단 · 전체 단어 · 추측 ${maxGuessesFor('extended')}번`,
};

/**
 * 허브 카드 정보
 * - modes: 지난 퍼즐 · 통계 모드 탭 ([id, 이름])
 * - dailies: 오늘의 퍼즐 카드 — open = 이 게임 랜딩 버튼 id (허브가 ?open=<id>로 연다)
 * - free: 허브 카드 안에서 고르는 자유 연습 모드 (?free=<mode>)
 */
export const meta = {
  title: '데일리 삼각관계',
  icon: '🔺',
  firstDate: '2026-09-01',
  modes: [['standard', '스탠다드'], ['extended', '익스텐디드']],
  dailies: [
    { mode: 'standard', open: 'btn-daily-play', desc: DESC.standard },
    { mode: 'extended', open: 'btn-daily-play-extended', desc: DESC.extended },
  ],
  free: [
    { mode: 'standard', desc: DESC.standard },
    { mode: 'extended', desc: DESC.extended },
  ],
};

/** 모드별 통계 저장 키 — 값은 { results: { [날짜]: { status, … } } } (허브 홈 · 농장이 끝낸 판을 셀 때) */
export const statsKey = (mode) => STATS_KEY(mode);

/** 그날 그 모드의 상태 배지 — kind: 'new' | 'playing' | 'solved' | 'failed' */
export function status(date, mode) {
  const r = loadStats(mode).results[date];
  if (r?.status === 'solved') return { text: '성공', kind: 'solved' };
  if (r?.status === 'failed') return { text: '실패', kind: 'failed' };
  if (loadProgress(date, mode)?.status === 'playing') return { text: '진행 중', kind: 'playing' };
  return { text: '플레이 전', kind: 'new' };
}

/** 달력 칸 — (날짜) => { val, kind: 'solved'|'failed' } | null. 성공 = 맞힌 시도 번호, 실패 = ✕ */
export function calendar(mode) {
  const { results } = loadStats(mode);
  return (date) => {
    const r = results[date];
    if (!r) return null;
    return r.status === 'solved' ? { kind: 'solved', val: r.attempt ? `${r.attempt}번` : '✓' } : { kind: 'failed', val: '✕' };
  };
}

/** 숫자 4개 + 분포 막대 */
export function stats(mode) {
  const s = summarize(dateStrKST(), mode);
  const labels = distBucketsFor(maxGuessesFor(mode));
  return {
    played: s.played, winRate: s.winRate, curStreak: s.curStreak, maxStreak: s.maxStreak,
    distTitle: '시도 분포',
    dist: labels.map((label, i) => ({ label, count: s.distribution[i], fail: i === labels.length - 1 })),
  };
}

/** 📋 달력 공유 문구 */
export function calendarShareText(mode, year, month) {
  const { results } = summarize(dateStrKST(), mode);
  return buildCalendarShareText({ results, year, month, variant: mode });
}

/** 오늘 결과 공유 문구 — 오늘 그 모드를 아직 안 끝냈으면 null */
export async function todayShareText(mode) {
  const today = dateStrKST();
  const p = loadProgress(today, mode);
  if (!p || p.status === 'playing') return null;
  return buildShareText({ date: today, guesses: p.guesses, variant: mode });
}
