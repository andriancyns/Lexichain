export type TileSuit = 'nature' | 'craft' | 'form' | 'action';

export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type SlotVerdict = 'correct' | 'misplaced' | 'decoy';

export interface TileCard {
  id: string;
  word: string;
  suit: TileSuit;
  isDecoy: boolean;
}

export interface ChainLinkMeta {
  /** Human-readable joined compound or phrase, e.g. "SUNFLOWER" or "HOLE PUNCH" */
  compound: string;
  /** Semantic editorial clue revealed by Tier 2 Hint */
  clue: string;
}

export interface PuzzleDefinition {
  id: string;
  number: number;
  title: string;
  startAnchor: string;
  endAnchor: string;
  /** Ordered IDs of the 4 bridge tiles that form the true chain */
  solutionIds: [string, string, string, string];
  /** All 6 tiles dealt in deterministic tray order (4 true + 2 decoys) */
  tiles: TileCard[];
  /** Five adjacent compound links: [Start->0, 0->1, 1->2, 2->3, 3->End] */
  links: [ChainLinkMeta, ChainLinkMeta, ChainLinkMeta, ChainLinkMeta, ChainLinkMeta];
  /** Two verified deterministic tile-logic clues displayed beside the board */
  logicClues: [string, string];
}

export interface AttemptRecord {
  attemptNumber: number;
  tileIds: [string, string, string, string];
  verdicts: [SlotVerdict, SlotVerdict, SlotVerdict, SlotVerdict];
  /** True for each of the 5 links [Start->0, 0->1, 1->2, 2->3, 3->End] that matched the solution pair */
  linksValid: [boolean, boolean, boolean, boolean, boolean];
}

export interface HintState {
  /** Tier 1: Eliminated a decoy tile ID */
  tier1Used: boolean;
  tier1EliminatedTileId: string | null;
  /** Tier 2: Revealed semantic clue for a specific link index (0..4) */
  tier2Used: boolean;
  tier2LinkIndex: number | null;
  /** Tier 3: Auto-locked a correct tile into a specific slot index (0..3) */
  tier3Used: boolean;
  tier3LockedSlotIndex: number | null;
}

export interface PuzzleSessionState {
  puzzleId: string;
  isDaily: boolean;
  /** Current 4 bridge slot placements (tile ID or null) */
  slots: [string | null, string | null, string | null, string | null];
  /** Slots permanently locked because of a prior 'correct' verdict or Tier 3 hint */
  lockedSlots: [boolean, boolean, boolean, boolean];
  /** Last evaluated verdicts for current slots (for highlighting misplaced tiles until moved) */
  slotVerdicts: [SlotVerdict | null, SlotVerdict | null, SlotVerdict | null, SlotVerdict | null];
  /** Tile IDs proven to be decoys via submission or Tier 1 hint */
  eliminatedTileIds: string[];
  /** Tile IDs proven to belong in the chain (misplaced or correct) */
  knownChainTileIds: string[];
  attempts: AttemptRecord[];
  hints: HintState;
  status: 'in_progress' | 'won' | 'lost';
  maxAttempts: number;
}

export interface CompletedPuzzleRecord {
  puzzleId: string;
  won: boolean;
  attemptsUsed: number;
  hintsUsed: number;
  completedAt: string;
}

export interface PlayerStats {
  gamesPlayed: number;
  gamesWon: number;
  currentStreak: number;
  maxStreak: number;
  lastDailyDateKey: string | null;
  /** Histogram of winning attempts (index 0 = 1 attempt, index 4 = 5 attempts) */
  attemptDistribution: [number, number, number, number, number];
  hintFreeWins: number;
  totalHintsUsed: number;
  completedPuzzles: Record<string, CompletedPuzzleRecord>;
}
