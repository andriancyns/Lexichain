import React from 'react';
import { formatLinkSpan } from '../game/engine';
import { SUIT_META } from '../game/puzzles';
import type { PuzzleDefinition, PuzzleSessionState, SlotVerdict } from '../game/types';

interface TileTrayAndHintsProps {
  puzzle: PuzzleDefinition;
  session: PuzzleSessionState;
  selectedTileId: string | null;
  onTileClick: (tileId: string) => void;
  onUseHintTier1: () => void;
  onUseHintTier2: () => void;
  onUseHintTier3: () => void;
}

export const TileTrayAndHints: React.FC<TileTrayAndHintsProps> = ({
  puzzle,
  session,
  selectedTileId,
  onTileClick,
  onUseHintTier1,
  onUseHintTier2,
  onUseHintTier3,
}) => {
  const isPlaying = session.status === 'in_progress';

  return (
    <section className="w-full max-w-[1120px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
      {/* Left 7 cols: Tactile Letterpress Tile Tray (6 cards: 4 true + 2 decoys) */}
      <div className="lg:col-span-7 rounded-2xl bg-white/90 border border-[#D4DCE5] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2 mb-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#141B24]">
              Letterpress Tile Rack
            </h2>
            <p className="text-xs text-[#64748B]">
              4 tiles belong in the chain · 2 are decoys · Click, drag, or press 1–6
            </p>
          </div>
          <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-[#64748B] font-medium">
            <span>❖ Nature</span>
            <span>▲ Craft</span>
            <span>◆ Form</span>
            <span>✦ Action</span>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3">
          {puzzle.tiles.map((tile, idx) => {
            const placedSlotIdx = session.slots.indexOf(tile.id);
            const isPlaced = placedSlotIdx !== -1;
            const isLocked = isPlaced && session.lockedSlots[placedSlotIdx];
            const isEliminated = session.eliminatedTileIds.includes(tile.id);
            const isKnownInChain = session.knownChainTileIds.includes(tile.id);
            const isSelected = selectedTileId === tile.id;

            let cardStyle =
              'bg-white border border-[#CBD5E1] text-[#141B24] tile-card-shadow hover:-translate-y-0.5 cursor-pointer';
            if (isEliminated) {
              cardStyle =
                'bg-[#FCEBEE]/70 border border-[#E5B8BF] text-[#9E2B3B] opacity-75 cursor-not-allowed';
            } else if (isLocked) {
              cardStyle =
                'bg-[#E8F5EF]/60 border border-[#157A54]/40 text-[#157A54] opacity-70 cursor-default';
            } else if (isPlaced) {
              cardStyle =
                'bg-[#EDF2F7] border border-dashed border-[#94A3B8] text-[#475569] cursor-pointer';
            } else if (isSelected) {
              cardStyle =
                'bg-[#EBF2FA] border border-[#1B4D89] text-[#141B24] tile-selected-shadow -translate-y-0.5 cursor-pointer';
            }

            const statusNote = isEliminated
              ? '✕ Decoy'
              : isLocked
                ? `✓ Slot ${placedSlotIdx + 1}`
                : isPlaced
                  ? `In Slot ${placedSlotIdx + 1}`
                  : isKnownInChain
                    ? '⇄ In Chain'
                    : SUIT_META[tile.suit].label;

            return (
              <button
                key={tile.id}
                type="button"
                data-testid={`tray-tile-${tile.id}`}
                draggable={isPlaying && !isEliminated && !isLocked}
                disabled={!isPlaying || isEliminated || isLocked}
                onClick={() => onTileClick(tile.id)}
                onDragStart={(e) => {
                  if (!isPlaying || isEliminated || isLocked) return;
                  e.dataTransfer.setData('text/plain', tile.id);
                  e.dataTransfer.effectAllowed = 'move';
                }}
                style={{ animationDelay: `${idx * 35}ms` }}
                aria-label={`Tile ${idx + 1}: ${tile.word}, ${tile.word.length} letters, ${SUIT_META[tile.suit].label} suit${isEliminated ? ', eliminated decoy' : isLocked ? `, locked in slot ${placedSlotIdx + 1}` : isPlaced ? `, placed in slot ${placedSlotIdx + 1}` : ''}`}
                className={`anim-deal min-h-[76px] rounded-xl px-3.5 py-2.5 flex flex-col justify-between text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] ${cardStyle}`}
              >
                <div className="flex items-center justify-between w-full text-[11px] font-mono-tabular">
                  <span className="opacity-60 font-semibold">{idx + 1}</span>
                  <span className="font-semibold">
                    {SUIT_META[tile.suit].glyph} {tile.word.length}L
                  </span>
                </div>

                <div
                  className={`text-center font-bold tracking-wider text-base sm:text-[17px] leading-tight ${
                    isEliminated ? 'line-through decoration-2' : ''
                  }`}
                >
                  {tile.word}
                </div>

                <div className="flex items-center justify-between w-full text-[11px] font-medium">
                  <span
                    className={
                      isEliminated
                        ? 'text-[#BE3144] font-semibold'
                        : isLocked
                          ? 'text-[#157A54] font-semibold'
                          : isKnownInChain
                            ? 'text-[#9A5B0B] font-semibold'
                            : 'text-[#64748B]'
                    }
                  >
                    {statusNote}
                  </span>
                  {isSelected && (
                    <span className="text-[#1B4D89] font-semibold">Selected</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right 5 cols: Three-Tier Hint Ladder + Attempt History Log */}
      <div className="lg:col-span-5 flex flex-col gap-4">
        {/* Three-Tier Hint System */}
        <div className="rounded-2xl bg-white/90 border border-[#D4DCE5] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-[#141B24]">
              Three-Tier Hint System
            </h2>
            <span className="font-mono-tabular text-xs text-[#64748B]">
              {(session.hints.tier1Used ? 1 : 0) +
                (session.hints.tier2Used ? 1 : 0) +
                (session.hints.tier3Used ? 1 : 0)}
              /3 Used
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <HintTierRow
              tier={1}
              title="Eliminate Decoy"
              description="Cross out one red-herring tile from your rack."
              used={session.hints.tier1Used}
              disabled={!isPlaying || session.hints.tier1Used}
              resultNote={
                session.hints.tier1Used
                  ? session.hints.tier1EliminatedTileId
                    ? `Eliminated ${puzzle.tiles.find((t) => t.id === session.hints.tier1EliminatedTileId)?.word ?? 'decoy'}`
                    : 'All decoys already cleared'
                  : null
              }
              onClick={onUseHintTier1}
            />

            <HintTierRow
              tier={2}
              title="Bridge Clue"
              description="Reveal an editorial clue for the earliest open link."
              used={session.hints.tier2Used}
              disabled={!isPlaying || session.hints.tier2Used}
              resultNote={
                session.hints.tier2Used && session.hints.tier2LinkIndex !== null
                  ? `${formatLinkSpan(session.hints.tier2LinkIndex)} clue active`
                  : null
              }
              onClick={onUseHintTier2}
            />

            <HintTierRow
              tier={3}
              title="Lock Exact Tile"
              description="Slide and lock the true tile into the earliest open slot."
              used={session.hints.tier3Used}
              disabled={!isPlaying || session.hints.tier3Used}
              resultNote={
                session.hints.tier3Used && session.hints.tier3LockedSlotIndex !== null
                  ? `Locked Slot ${session.hints.tier3LockedSlotIndex + 1}`
                  : null
              }
              onClick={onUseHintTier3}
            />
          </div>
        </div>

        {/* Attempt Log */}
        <div className="rounded-2xl bg-white/90 border border-[#D4DCE5] p-4 sm:p-5">
          <div className="flex items-center justify-between mb-2.5">
            <h2 className="text-sm font-semibold text-[#141B24]">
              Deduction Log
            </h2>
            <div className="flex items-center gap-2.5 text-[11px] text-[#64748B]">
              <span className="text-[#157A54] font-semibold">✓ Exact</span>
              <span className="text-[#9A5B0B] font-semibold">⇄ Move</span>
              <span className="text-[#BE3144] font-semibold">✕ Decoy</span>
            </div>
          </div>

          {session.attempts.length === 0 ? (
            <p className="text-xs text-[#64748B] py-2">
              Place four tiles and check your chain to record your first deduction row.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5" data-testid="deduction-log">
              {session.attempts.map((attempt) => (
                <div
                  key={attempt.attemptNumber}
                  className="flex items-center justify-between gap-2 py-1.5 px-2.5 rounded-lg bg-[#F8FAFC] border border-[#E6ECF2]"
                >
                  <span className="font-mono-tabular text-xs font-semibold text-[#64748B] w-7">
                    #{attempt.attemptNumber}
                  </span>
                  <div className="grid grid-cols-4 gap-1.5 flex-1">
                    {attempt.tileIds.map((tid, idx) => {
                      const word =
                        puzzle.tiles.find((t) => t.id === tid)?.word ?? tid.toUpperCase();
                      const verdict = attempt.verdicts[idx];
                      return (
                        <VerdictCell key={idx} word={word} verdict={verdict} />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

interface HintTierRowProps {
  tier: 1 | 2 | 3;
  title: string;
  description: string;
  used: boolean;
  disabled: boolean;
  resultNote: string | null;
  onClick: () => void;
}

const HintTierRow: React.FC<HintTierRowProps> = ({
  tier,
  title,
  description,
  used,
  disabled,
  resultNote,
  onClick,
}) => {
  return (
    <button
      type="button"
      data-testid={`hint-tier-${tier}`}
      disabled={disabled}
      onClick={onClick}
      className={`w-full min-h-[54px] px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-[#1B4D89] ${
        used
          ? 'bg-[#FDF4E3]/70 border-[#E5C185] text-[#7A4707] cursor-default'
          : disabled
            ? 'bg-[#F8FAFC] border-[#E2E8F0] text-[#94A3B8] cursor-not-allowed'
            : 'bg-white border-[#CBD5E1] hover:border-[#B56E11] hover:bg-[#FDF9F0] text-[#141B24] cursor-pointer'
      }`}
    >
      <div className="min-w-0">
        <div className="flex items-center gap-2 text-xs sm:text-[13px] font-semibold">
          <span className="font-mono-tabular text-[#B56E11]">Tier {tier}</span>
          <span aria-hidden="true">·</span>
          <span>{title}</span>
        </div>
        <p className="text-[11px] text-[#64748B] truncate mt-0.5">
          {resultNote ?? description}
        </p>
      </div>
      <span
        className={`font-mono-tabular text-[11px] font-semibold whitespace-nowrap shrink-0 ${
          used ? 'text-[#9A5B0B]' : 'text-[#1B4D89]'
        }`}
      >
        {used ? 'Used ✓' : 'Use'}
      </span>
    </button>
  );
};

const VerdictCell: React.FC<{ word: string; verdict: SlotVerdict }> = ({
  word,
  verdict,
}) => {
  const styles =
    verdict === 'correct'
      ? 'bg-[#E8F5EF] text-[#115E41] border-[#157A54]/30'
      : verdict === 'misplaced'
        ? 'bg-[#FDF4E3] text-[#7A4707] border-[#B56E11]/35'
        : 'bg-[#FCEBEE] text-[#9E2B3B] border-[#BE3144]/30';
  const symbol = verdict === 'correct' ? '✓' : verdict === 'misplaced' ? '⇄' : '✕';

  return (
    <div
      className={`px-1.5 py-1 rounded border text-[10px] font-mono-tabular font-semibold flex items-center justify-between gap-1 truncate ${styles}`}
      title={`${word}: ${verdict}`}
    >
      <span className="truncate">{word}</span>
      <span aria-hidden="true">{symbol}</span>
    </div>
  );
};
