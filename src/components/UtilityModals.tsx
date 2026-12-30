import React from 'react';
import { PUZZLES } from '../game/puzzles';
import type { PlayerStats, PuzzleDefinition } from '../game/types';

interface PauseModalProps {
  puzzle: PuzzleDefinition;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  puzzle,
  onResume,
  onRestart,
  onReturnTitle,
}) => (
  <div
    className="fixed inset-0 z-40 bg-[#141B24]/55 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="pause-modal-title"
  >
    <div className="anim-modal w-full max-w-sm rounded-2xl bg-white border border-[#D4DCE5] shadow-xl p-6">
      <p className="text-xs font-mono-tabular font-semibold text-[#64748B]">
        Lexichain #{puzzle.number} · {puzzle.title}
      </p>
      <h2
        id="pause-modal-title"
        className="font-display text-2xl font-bold text-[#141B24] mt-0.5 mb-5"
      >
        Game Paused
      </h2>

      <div className="flex flex-col gap-2.5">
        <button
          type="button"
          onClick={onResume}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#1B4D89] hover:bg-[#153D6E] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Resume Puzzle
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-[#141B24] text-sm font-semibold transition-colors cursor-pointer"
        >
          Restart Puzzle
        </button>
        <button
          type="button"
          onClick={onReturnTitle}
          className="w-full min-h-[46px] px-5 py-2.5 rounded-lg text-[#475569] hover:text-[#141B24] hover:bg-[#F3F5F7] text-sm font-medium transition-colors cursor-pointer"
        >
          Return to Title
        </button>
      </div>
    </div>
  </div>
);

interface StatsModalProps {
  stats: PlayerStats;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({ stats, onClose }) => {
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.gamesWon / stats.gamesPlayed) * 100) : 0;
  const maxDist = Math.max(1, ...stats.attemptDistribution);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#141B24]/55 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
    >
      <div className="anim-modal w-full max-w-md rounded-2xl bg-white border border-[#D4DCE5] shadow-xl p-6">
        <div className="flex items-center justify-between mb-5">
          <h2
            id="stats-modal-title"
            className="font-display text-2xl font-bold text-[#141B24]"
          >
            Streak Statistics
          </h2>
          <button
            type="button"
            aria-label="Close Statistics"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#141B24] hover:bg-[#E7ECF1] cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="grid grid-cols-4 gap-2 mb-6">
          <StatTile value={stats.gamesPlayed} label="Played" />
          <StatTile value={`${winRate}%`} label="Win Rate" />
          <StatTile value={stats.currentStreak} label="Streak" accent />
          <StatTile value={stats.maxStreak} label="Best" />
        </div>

        <div className="mb-5">
          <div className="flex items-center justify-between text-xs font-semibold text-[#475569] mb-2.5">
            <span>SOLVE ATTEMPT DISTRIBUTION</span>
            <span className="font-mono-tabular text-[#64748B]">
              Hint-Free Wins: {stats.hintFreeWins}
            </span>
          </div>
          <div className="flex flex-col gap-2">
            {stats.attemptDistribution.map((count, idx) => {
              const pct = Math.max(8, Math.round((count / maxDist) * 100));
              return (
                <div key={idx} className="flex items-center gap-2.5 text-xs">
                  <span className="font-mono-tabular font-semibold text-[#475569] w-4">
                    {idx + 1}
                  </span>
                  <div className="flex-1 h-6 rounded bg-[#F1F5F9] overflow-hidden">
                    <div
                      className={`h-full rounded flex items-center justify-end px-2 font-mono-tabular font-semibold transition-all duration-200 ${
                        count > 0
                          ? 'bg-[#1B4D89] text-white'
                          : 'bg-[#DCE3EC] text-[#64748B]'
                      }`}
                      style={{ width: count > 0 ? `${pct}%` : '28px' }}
                    >
                      {count}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full min-h-[44px] rounded-lg bg-[#141B24] hover:bg-[#232F3E] text-white text-sm font-semibold transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>
    </div>
  );
};

const StatTile: React.FC<{ value: string | number; label: string; accent?: boolean }> = ({
  value,
  label,
  accent,
}) => (
  <div className="rounded-xl border border-[#DCE3EC] bg-[#F8FAFC] py-3 px-2 text-center">
    <div
      className={`font-mono-tabular text-xl font-bold ${
        accent ? 'text-[#157A54]' : 'text-[#141B24]'
      }`}
    >
      {value}
    </div>
    <div className="text-[11px] text-[#64748B] mt-0.5">{label}</div>
  </div>
);

interface ArchiveModalProps {
  dailyPuzzleId: string;
  activePuzzleId: string;
  stats: PlayerStats;
  onSelectPuzzle: (puzzleId: string) => void;
  onClose: () => void;
}

export const ArchiveModal: React.FC<ArchiveModalProps> = ({
  dailyPuzzleId,
  activePuzzleId,
  stats,
  onSelectPuzzle,
  onClose,
}) => (
  <div
    className="fixed inset-0 z-50 bg-[#141B24]/55 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="archive-modal-title"
  >
    <div className="anim-modal w-full max-w-md max-h-[82vh] flex flex-col rounded-2xl bg-white border border-[#D4DCE5] shadow-xl p-6">
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div>
          <h2
            id="archive-modal-title"
            className="font-display text-2xl font-bold text-[#141B24]"
          >
            Puzzle Archive
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            14 handcrafted word-chain editions
          </p>
        </div>
        <button
          type="button"
          aria-label="Close Archive"
          onClick={onClose}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#141B24] hover:bg-[#E7ECF1] cursor-pointer"
        >
          ✕
        </button>
      </div>

      <div className="overflow-y-auto flex-1 flex flex-col gap-2 pr-1">
        {PUZZLES.map((p) => {
          const record = stats.completedPuzzles[p.id];
          const isDaily = p.id === dailyPuzzleId;
          const isActive = p.id === activePuzzleId;

          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPuzzle(p.id)}
              className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#EBF2FA] border-[#1B4D89]'
                  : 'bg-white border-[#DCE3EC] hover:bg-[#F8FAFC] hover:border-[#94A3B8]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-sm font-semibold text-[#141B24]">
                  <span className="font-mono-tabular">#{p.number}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{p.title}</span>
                  {isDaily && (
                    <span className="text-[11px] font-mono-tabular text-[#1B4D89] font-semibold">
                      Today
                    </span>
                  )}
                </div>
                <div className="text-xs font-mono-tabular text-[#64748B] mt-0.5">
                  {p.startAnchor} → … → {p.endAnchor}
                </div>
              </div>

              <div className="text-xs font-mono-tabular font-semibold whitespace-nowrap shrink-0">
                {record ? (
                  record.won ? (
                    <span className="text-[#157A54]">✓ {record.attemptsUsed}/5</span>
                  ) : (
                    <span className="text-[#BE3144]">✕ X/5</span>
                  )
                ) : (
                  <span className="text-[#64748B]">Play</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  </div>
);

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => (
  <div
    className="fixed inset-0 z-50 bg-[#141B24]/55 flex items-center justify-center p-4"
    role="dialog"
    aria-modal="true"
    aria-labelledby="rules-modal-title"
  >
    <div className="anim-modal w-full max-w-lg max-h-[86vh] overflow-y-auto rounded-2xl bg-white border border-[#D4DCE5] shadow-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2
          id="rules-modal-title"
          className="font-display text-2xl font-bold text-[#141B24]"
        >
          How to Play
        </h2>
        <button
          type="button"
          aria-label="Close How to Play"
          onClick={onClose}
          className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#141B24] hover:bg-[#E7ECF1] cursor-pointer"
        >
          ✕
        </button>
      </div>

      <div className="space-y-4 text-sm text-[#334155] leading-relaxed">
        <p>
          Bridge the <strong className="text-[#141B24]">Start</strong> and{' '}
          <strong className="text-[#141B24]">Finish</strong> anchor words by placing{' '}
          <strong className="text-[#141B24]">4 tiles</strong> in order so every adjacent pair forms
          a familiar compound word or two-word phrase.
        </p>

        <div className="rounded-xl bg-[#F3F5F7] border border-[#DCE3EC] p-3.5 text-xs">
          <div className="font-semibold text-[#141B24] mb-1">Example</div>
          <div className="font-mono-tabular text-[#141B24]">
            SUN → FLOWER → POT → HOLE → PUNCH → LINE
          </div>
          <div className="text-[#64748B] mt-1">
            Sunflower · Flowerpot · Pothole · Hole Punch · Punchline
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-[#141B24] mb-1.5">Tile-Logic &amp; Decoys</h3>
          <p>
            Your rack holds <strong>6 tiles</strong>: 4 belong in the chain and 2 are plausible
            decoys. Use each tile’s letter count, suit symbol (❖ Nature, ▲ Craft, ◆ Form, ✦ Action),
            and the two logic clues below the board to deduce placements before submitting.
          </p>
        </div>

        <div>
          <h3 className="font-semibold text-[#141B24] mb-1.5">Submission Verdicts</h3>
          <ul className="space-y-1.5 text-xs sm:text-sm">
            <li>
              <strong className="text-[#157A54]">✓ Locked:</strong> Right tile in the exact slot. It
              stays locked for the rest of the puzzle.
            </li>
            <li>
              <strong className="text-[#9A5B0B]">⇄ Move slot:</strong> This tile belongs in the
              chain, but in a different slot.
            </li>
            <li>
              <strong className="text-[#BE3144]">✕ Decoy:</strong> Not part of the chain. It is
              permanently crossed out from your rack.
            </li>
          </ul>
        </div>

        <div>
          <h3 className="font-semibold text-[#141B24] mb-1.5">Three-Tier Hint System</h3>
          <p>
            Need a nudge? Use <strong>Tier 1</strong> to eliminate a decoy,{' '}
            <strong>Tier 2</strong> to reveal a semantic link clue, or <strong>Tier 3</strong> to
            lock the exact tile in the earliest open slot.
          </p>
        </div>
      </div>

      <button
        type="button"
        onClick={onClose}
        className="w-full min-h-[44px] mt-6 rounded-lg bg-[#1B4D89] hover:bg-[#153D6E] text-white text-sm font-semibold transition-colors cursor-pointer"
      >
        Got It
      </button>
    </div>
  </div>
);
