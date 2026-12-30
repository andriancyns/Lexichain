import { createInitialStats } from './engine';
import type { PlayerStats, PuzzleSessionState } from './types';

const STATS_KEY = 'lexichain.stats.v1';
const SESSIONS_KEY = 'lexichain.sessions.v1';
const MUTE_KEY = 'lexichain.muted.v1';

export function loadPlayerStats(): PlayerStats {
  try {
    const raw = window.localStorage.getItem(STATS_KEY);
    if (!raw) return createInitialStats();
    const parsed = JSON.parse(raw) as Partial<PlayerStats>;
    return {
      ...createInitialStats(),
      ...parsed,
      attemptDistribution:
        Array.isArray(parsed.attemptDistribution) && parsed.attemptDistribution.length === 5
          ? (parsed.attemptDistribution as [number, number, number, number, number])
          : [0, 0, 0, 0, 0],
      completedPuzzles: parsed.completedPuzzles ?? {},
    };
  } catch {
    return createInitialStats();
  }
}

export function savePlayerStats(stats: PlayerStats): void {
  try {
    window.localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export function loadSavedSessions(): Record<string, PuzzleSessionState> {
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, PuzzleSessionState>;
  } catch {
    return {};
  }
}

export function savePuzzleSession(session: PuzzleSessionState): void {
  try {
    const all = loadSavedSessions();
    all[session.puzzleId] = session;
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

export function clearPuzzleSession(puzzleId: string): void {
  try {
    const all = loadSavedSessions();
    delete all[puzzleId];
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(all));
  } catch {
    // Ignore storage errors
  }
}

export function loadMutedPreference(): boolean {
  try {
    return window.localStorage.getItem(MUTE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMutedPreference(muted: boolean): void {
  try {
    window.localStorage.setItem(MUTE_KEY, String(muted));
  } catch {
    // Ignore storage errors
  }
}
