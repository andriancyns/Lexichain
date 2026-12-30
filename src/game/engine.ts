import { PUZZLES } from './puzzles';
import type {
  AttemptRecord,
  HintState,
  PlayerStats,
  PuzzleDefinition,
  PuzzleSessionState,
  SlotVerdict,
} from './types';

export const MAX_ATTEMPTS = 5;

const LINK_SPAN_LABELS = [
  'Start → Slot 1',
  'Slot 1 → Slot 2',
  'Slot 2 → Slot 3',
  'Slot 3 → Slot 4',
  'Slot 4 → Finish',
] as const;

export function formatLinkSpan(linkIndex: number): string {
  return LINK_SPAN_LABELS[linkIndex] ?? `Link ${linkIndex + 1}`;
}

export function getDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  const py = dt.getUTCFullYear();
  const pm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const pd = String(dt.getUTCDate()).padStart(2, '0');
  return `${py}-${pm}-${pd}`;
}

/**
 * Deterministic daily puzzle selector anchored to a fixed epoch so today's daily
 * is always Puzzle #142 on launch day and cycles smoothly through all 14 puzzles.
 */
export function getDailyPuzzle(date: Date = new Date()): PuzzleDefinition {
  const anchorUtc = Date.UTC(2026, 11, 29); // 2026-12-29 -> index 0 (#142)
  const currentUtc = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const dayOffset = Math.floor((currentUtc - anchorUtc) / 86_400_000);
  const idx = ((dayOffset % PUZZLES.length) + PUZZLES.length) % PUZZLES.length;
  return PUZZLES[idx];
}

export function getPuzzleById(id: string): PuzzleDefinition {
  return PUZZLES.find((p) => p.id === id) ?? PUZZLES[0];
}

export function createInitialHintState(): HintState {
  return {
    tier1Used: false,
    tier1EliminatedTileId: null,
    tier2Used: false,
    tier2LinkIndex: null,
    tier3Used: false,
    tier3LockedSlotIndex: null,
  };
}

export function createInitialSession(
  puzzle: PuzzleDefinition,
  isDaily: boolean
): PuzzleSessionState {
  return {
    puzzleId: puzzle.id,
    isDaily,
    slots: [null, null, null, null],
    lockedSlots: [false, false, false, false],
    slotVerdicts: [null, null, null, null],
    eliminatedTileIds: [],
    knownChainTileIds: [],
    attempts: [],
    hints: createInitialHintState(),
    status: 'in_progress',
    maxAttempts: MAX_ATTEMPTS,
  };
}

export function createInitialStats(): PlayerStats {
  return {
    gamesPlayed: 0,
    gamesWon: 0,
    currentStreak: 0,
    maxStreak: 0,
    lastDailyDateKey: null,
    attemptDistribution: [0, 0, 0, 0, 0],
    hintFreeWins: 0,
    totalHintsUsed: 0,
    completedPuzzles: {},
  };
}

export function countHintsUsed(hints: HintState): number {
  return (hints.tier1Used ? 1 : 0) + (hints.tier2Used ? 1 : 0) + (hints.tier3Used ? 1 : 0);
}

export function placeTileInSlot(
  session: PuzzleSessionState,
  tileId: string,
  targetSlotIndex?: number
): PuzzleSessionState {
  if (session.status !== 'in_progress') return session;
  if (session.eliminatedTileIds.includes(tileId)) return session;

  const existingIndex = session.slots.indexOf(tileId);
  // Cannot move a tile that is already locked
  if (existingIndex !== -1 && session.lockedSlots[existingIndex]) {
    return session;
  }

  let slotIdx = targetSlotIndex;
  if (slotIdx === undefined) {
    // Auto-place into first empty unlocked slot
    slotIdx = session.slots.findIndex((id, i) => id === null && !session.lockedSlots[i]);
    if (slotIdx === -1) return session;
  }

  if (slotIdx < 0 || slotIdx > 3 || session.lockedSlots[slotIdx]) {
    return session;
  }

  const nextSlots: PuzzleSessionState['slots'] = [...session.slots];
  const nextVerdicts: PuzzleSessionState['slotVerdicts'] = [...session.slotVerdicts];

  if (existingIndex !== -1) {
    // Swap tiles if target slot already holds an unlocked tile
    const displaced = nextSlots[slotIdx];
    nextSlots[slotIdx] = tileId;
    nextSlots[existingIndex] = displaced;
    nextVerdicts[slotIdx] = null;
    nextVerdicts[existingIndex] = null;
  } else {
    nextSlots[slotIdx] = tileId;
    nextVerdicts[slotIdx] = null;
  }

  return {
    ...session,
    slots: nextSlots,
    slotVerdicts: nextVerdicts,
  };
}

export function removeTileFromSlot(
  session: PuzzleSessionState,
  slotIndex: number
): PuzzleSessionState {
  if (session.status !== 'in_progress') return session;
  if (slotIndex < 0 || slotIndex > 3 || session.lockedSlots[slotIndex]) return session;
  if (session.slots[slotIndex] === null) return session;

  const nextSlots: PuzzleSessionState['slots'] = [...session.slots];
  const nextVerdicts: PuzzleSessionState['slotVerdicts'] = [...session.slotVerdicts];
  nextSlots[slotIndex] = null;
  nextVerdicts[slotIndex] = null;

  return {
    ...session,
    slots: nextSlots,
    slotVerdicts: nextVerdicts,
  };
}

export function removeLastUnlockedTile(session: PuzzleSessionState): PuzzleSessionState {
  if (session.status !== 'in_progress') return session;
  for (let i = 3; i >= 0; i--) {
    if (!session.lockedSlots[i] && session.slots[i] !== null) {
      return removeTileFromSlot(session, i);
    }
  }
  return session;
}

export function clearUnlockedSlots(session: PuzzleSessionState): PuzzleSessionState {
  if (session.status !== 'in_progress') return session;
  const nextSlots: PuzzleSessionState['slots'] = [...session.slots];
  const nextVerdicts: PuzzleSessionState['slotVerdicts'] = [...session.slotVerdicts];
  for (let i = 0; i < 4; i++) {
    if (!session.lockedSlots[i]) {
      nextSlots[i] = null;
      nextVerdicts[i] = null;
    }
  }
  return {
    ...session,
    slots: nextSlots,
    slotVerdicts: nextVerdicts,
  };
}

export function canSubmitChain(session: PuzzleSessionState): boolean {
  return (
    session.status === 'in_progress' &&
    session.slots.every((id) => id !== null)
  );
}

/**
 * Evaluates a complete 4-slot chain submission against the puzzle solution.
 * - 'correct': tile matches solutionIds[i] -> permanently locks slot i
 * - 'misplaced': tile belongs to solutionIds at a different slot -> stays placed with amber marker
 * - 'decoy': tile is not in solutionIds -> cleared from slot and permanently marked eliminated
 */
export function evaluateChainAttempt(
  puzzle: PuzzleDefinition,
  session: PuzzleSessionState
): PuzzleSessionState {
  if (!canSubmitChain(session)) return session;

  const placed = session.slots as [string, string, string, string];
  const solutionSet = new Set<string>(puzzle.solutionIds);

  const verdicts: [SlotVerdict, SlotVerdict, SlotVerdict, SlotVerdict] = [
    'decoy',
    'decoy',
    'decoy',
    'decoy',
  ];

  const nextLocked: [boolean, boolean, boolean, boolean] = [...session.lockedSlots];
  const nextSlots: PuzzleSessionState['slots'] = [...session.slots];
  const nextSlotVerdicts: PuzzleSessionState['slotVerdicts'] = [...session.slotVerdicts];
  const eliminatedSet = new Set(session.eliminatedTileIds);
  const knownChainSet = new Set(session.knownChainTileIds);

  for (let i = 0; i < 4; i++) {
    const tileId = placed[i];
    if (tileId === puzzle.solutionIds[i]) {
      verdicts[i] = 'correct';
      nextLocked[i] = true;
      nextSlotVerdicts[i] = 'correct';
      knownChainSet.add(tileId);
    } else if (solutionSet.has(tileId)) {
      verdicts[i] = 'misplaced';
      nextSlotVerdicts[i] = 'misplaced';
      knownChainSet.add(tileId);
    } else {
      verdicts[i] = 'decoy';
      eliminatedSet.add(tileId);
      nextSlots[i] = null;
      nextSlotVerdicts[i] = null;
    }
  }

  // Evaluate adjacent link validity against true solution pairs
  const linksValid: [boolean, boolean, boolean, boolean, boolean] = [
    placed[0] === puzzle.solutionIds[0],
    placed[0] === puzzle.solutionIds[0] && placed[1] === puzzle.solutionIds[1],
    placed[1] === puzzle.solutionIds[1] && placed[2] === puzzle.solutionIds[2],
    placed[2] === puzzle.solutionIds[2] && placed[3] === puzzle.solutionIds[3],
    placed[3] === puzzle.solutionIds[3],
  ];

  const attemptRecord: AttemptRecord = {
    attemptNumber: session.attempts.length + 1,
    tileIds: placed,
    verdicts,
    linksValid,
  };

  const nextAttempts = [...session.attempts, attemptRecord];
  const allCorrect = verdicts.every((v) => v === 'correct');
  const outOfAttempts = !allCorrect && nextAttempts.length >= session.maxAttempts;

  return {
    ...session,
    slots: allCorrect ? placed : nextSlots,
    lockedSlots: allCorrect ? [true, true, true, true] : nextLocked,
    slotVerdicts: allCorrect
      ? ['correct', 'correct', 'correct', 'correct']
      : nextSlotVerdicts,
    eliminatedTileIds: Array.from(eliminatedSet),
    knownChainTileIds: Array.from(knownChainSet),
    attempts: nextAttempts,
    status: allCorrect ? 'won' : outOfAttempts ? 'lost' : 'in_progress',
  };
}

/**
 * Tier 1 Hint: Eliminate one uneliminated decoy tile from the tray (and remove it from a slot if placed).
 */
export function applyHintTier1(
  puzzle: PuzzleDefinition,
  session: PuzzleSessionState
): PuzzleSessionState {
  if (session.status !== 'in_progress' || session.hints.tier1Used) return session;

  const decoyTile = puzzle.tiles.find(
    (t) => t.isDecoy && !session.eliminatedTileIds.includes(t.id)
  );
  if (!decoyTile) {
    // Both decoys already eliminated through play; mark tier 1 used without error
    return {
      ...session,
      hints: {
        ...session.hints,
        tier1Used: true,
        tier1EliminatedTileId: null,
      },
    };
  }

  const nextSlots: PuzzleSessionState['slots'] = [...session.slots];
  const nextVerdicts: PuzzleSessionState['slotVerdicts'] = [...session.slotVerdicts];
  const placedIdx = nextSlots.indexOf(decoyTile.id);
  if (placedIdx !== -1 && !session.lockedSlots[placedIdx]) {
    nextSlots[placedIdx] = null;
    nextVerdicts[placedIdx] = null;
  }

  return {
    ...session,
    slots: nextSlots,
    slotVerdicts: nextVerdicts,
    eliminatedTileIds: [...session.eliminatedTileIds, decoyTile.id],
    hints: {
      ...session.hints,
      tier1Used: true,
      tier1EliminatedTileId: decoyTile.id,
    },
  };
}

/**
 * Tier 2 Hint: Reveal the semantic compound clue for the earliest link touching an unlocked slot.
 */
export function applyHintTier2(
  _puzzle: PuzzleDefinition,
  session: PuzzleSessionState
): PuzzleSessionState {
  if (session.status !== 'in_progress' || session.hints.tier2Used) return session;

  const firstUnlockedSlot = session.lockedSlots.findIndex((locked) => !locked);
  const linkIndex = firstUnlockedSlot === -1 ? 0 : firstUnlockedSlot;

  return {
    ...session,
    hints: {
      ...session.hints,
      tier2Used: true,
      tier2LinkIndex: linkIndex,
    },
  };
}

/**
 * Tier 3 Hint: Auto-place and permanently lock the exact correct tile into the earliest unlocked slot.
 */
export function applyHintTier3(
  puzzle: PuzzleDefinition,
  session: PuzzleSessionState
): PuzzleSessionState {
  if (session.status !== 'in_progress' || session.hints.tier3Used) return session;

  const targetSlot = session.lockedSlots.findIndex((locked) => !locked);
  if (targetSlot === -1) return session;

  const correctTileId = puzzle.solutionIds[targetSlot];
  const nextSlots: PuzzleSessionState['slots'] = [...session.slots];
  const nextLocked: [boolean, boolean, boolean, boolean] = [...session.lockedSlots];
  const nextVerdicts: PuzzleSessionState['slotVerdicts'] = [...session.slotVerdicts];

  // If the correct tile was sitting in another unlocked slot, vacate that old slot first
  const currentIdx = nextSlots.indexOf(correctTileId);
  if (currentIdx !== -1 && currentIdx !== targetSlot && !nextLocked[currentIdx]) {
    nextSlots[currentIdx] = null;
    nextVerdicts[currentIdx] = null;
  }

  nextSlots[targetSlot] = correctTileId;
  nextLocked[targetSlot] = true;
  nextVerdicts[targetSlot] = 'correct';

  const knownSet = new Set(session.knownChainTileIds);
  knownSet.add(correctTileId);

  // If locking this final slot completes all 4 slots, record a clean finish!
  const allLocked = nextLocked.every(Boolean);
  let nextAttempts = session.attempts;
  let nextStatus: PuzzleSessionState['status'] = session.status;

  if (allLocked) {
    const finalTiles = nextSlots as [string, string, string, string];
    const autoAttempt: AttemptRecord = {
      attemptNumber: session.attempts.length + 1,
      tileIds: finalTiles,
      verdicts: ['correct', 'correct', 'correct', 'correct'],
      linksValid: [true, true, true, true, true],
    };
    nextAttempts = [...session.attempts, autoAttempt];
    nextStatus = 'won';
  }

  return {
    ...session,
    slots: nextSlots,
    lockedSlots: nextLocked,
    slotVerdicts: nextVerdicts,
    knownChainTileIds: Array.from(knownSet),
    attempts: nextAttempts,
    status: nextStatus,
    hints: {
      ...session.hints,
      tier3Used: true,
      tier3LockedSlotIndex: targetSlot,
    },
  };
}

/**
 * Generates a compact, spoiler-free shareable Unicode grid.
 * Never includes any solution words, anchors, or clues.
 */
export function generateSpoilerFreeGrid(
  puzzle: PuzzleDefinition,
  session: PuzzleSessionState,
  currentStreak: number
): string {
  const won = session.status === 'won';
  const scoreLabel = won ? `${session.attempts.length}/${session.maxAttempts}` : `X/${session.maxAttempts}`;
  const hintsUsed = countHintsUsed(session.hints);

  const verdictToGlyph = (v: SlotVerdict): string => {
    if (v === 'correct') return '🟩';
    if (v === 'misplaced') return '🟨';
    return '🟥';
  };

  const rows = session.attempts.map((a) => a.verdicts.map(verdictToGlyph).join(''));

  const tierIndicators = [
    session.hints.tier1Used ? '●' : '○',
    session.hints.tier2Used ? '●' : '○',
    session.hints.tier3Used ? '●' : '○',
  ].join('');

  const lines = [
    `Lexichain #${puzzle.number} · ${scoreLabel}`,
    ...rows,
    `Hints ${tierIndicators} (${hintsUsed}/3)${currentStreak > 0 ? ` · Streak ${currentStreak}` : ''}`,
  ];

  return lines.join('\n');
}

/**
 * Updates persistent player stats when a puzzle finishes.
 * Prevents double-counting the same puzzle ID.
 */
export function recordCompletedPuzzle(
  stats: PlayerStats,
  puzzleId: string,
  isDaily: boolean,
  dateKey: string,
  won: boolean,
  attemptsUsed: number,
  hintsUsed: number
): PlayerStats {
  if (stats.completedPuzzles[puzzleId]) {
    return stats;
  }

  const nextDist: [number, number, number, number, number] = [...stats.attemptDistribution];
  if (won && attemptsUsed >= 1 && attemptsUsed <= 5) {
    nextDist[attemptsUsed - 1] += 1;
  }

  let nextCurrentStreak = stats.currentStreak;
  let nextMaxStreak = stats.maxStreak;
  let nextLastDaily = stats.lastDailyDateKey;

  if (isDaily) {
    if (won) {
      const yesterday = getPreviousDateKey(dateKey);
      if (stats.lastDailyDateKey === yesterday) {
        nextCurrentStreak = stats.currentStreak + 1;
      } else if (stats.lastDailyDateKey === dateKey) {
        nextCurrentStreak = Math.max(1, stats.currentStreak);
      } else {
        nextCurrentStreak = 1;
      }
      nextMaxStreak = Math.max(stats.maxStreak, nextCurrentStreak);
      nextLastDaily = dateKey;
    } else {
      nextCurrentStreak = 0;
      nextLastDaily = dateKey;
    }
  } else if (won && stats.currentStreak === 0 && stats.gamesPlayed === 0) {
    // Allow first archive win to show progress only if not daily; daily streak stays honest
    nextCurrentStreak = stats.currentStreak;
  }

  return {
    gamesPlayed: stats.gamesPlayed + 1,
    gamesWon: stats.gamesWon + (won ? 1 : 0),
    currentStreak: nextCurrentStreak,
    maxStreak: nextMaxStreak,
    lastDailyDateKey: nextLastDaily,
    attemptDistribution: nextDist,
    hintFreeWins: stats.hintFreeWins + (won && hintsUsed === 0 ? 1 : 0),
    totalHintsUsed: stats.totalHintsUsed + hintsUsed,
    completedPuzzles: {
      ...stats.completedPuzzles,
      [puzzleId]: {
        puzzleId,
        won,
        attemptsUsed,
        hintsUsed,
        completedAt: new Date().toISOString(),
      },
    },
  };
}
