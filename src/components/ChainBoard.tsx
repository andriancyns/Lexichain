import React, { useState } from 'react';
import { formatLinkSpan } from '../game/engine';
import { SUIT_META } from '../game/puzzles';
import type { PuzzleDefinition, PuzzleSessionState, TileCard } from '../game/types';

interface ChainBoardProps {
  puzzle: PuzzleDefinition;
  session: PuzzleSessionState;
  selectedTileId: string | null;
  flipNonce: number;
  shakeNonce: number;
  lastPlacedSlot: number | null;
  feedbackMessage: string | null;
  onSlotClick: (slotIndex: number) => void;
  onDropTileOnSlot: (tileId: string, slotIndex: number) => void;
  onSubmitChain: () => void;
  onUndo: () => void;
  onClearUnlocked: () => void;
  onViewResults: () => void;
}

export const ChainBoard: React.FC<ChainBoardProps> = ({
  puzzle,
  session,
  selectedTileId,
  flipNonce,
  shakeNonce,
  lastPlacedSlot,
  feedbackMessage,
  onSlotClick,
  onDropTileOnSlot,
  onSubmitChain,
  onUndo,
  onClearUnlocked,
  onViewResults,
}) => {
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);

  const tileById = new Map<string, TileCard>(puzzle.tiles.map((t) => [t.id, t]));
  const canSubmit =
    session.status === 'in_progress' && session.slots.every((id) => id !== null);
  const hasUnlockedTile = session.slots.some((id, idx) => id !== null && !session.lockedSlots[idx]);

  // Determine whether a link connector (0..4) is confirmed locked
  const isLinkConfirmed = (linkIdx: number): boolean => {
    if (session.status === 'won') return true;
    if (linkIdx === 0) return session.lockedSlots[0];
    if (linkIdx === 4) return session.lockedSlots[3];
    return session.lockedSlots[linkIdx - 1] && session.lockedSlots[linkIdx];
  };

  return (
    <section
      aria-label="Word Chain Board"
      className="w-full max-w-[1120px] mx-auto"
    >
      {/* Mobile compact edition line */}
      <div className="flex sm:hidden items-center justify-between text-xs text-[#64748B] mb-2 px-1">
        <span className="font-mono-tabular font-semibold text-[#141B24]">
          #{puzzle.number} · {puzzle.title}
        </span>
        <span>{session.isDaily ? 'Daily Edition' : 'Archive'}</span>
      </div>

      {/* Main 6-Node Letterpress Chain Track */}
      <div
        key={`shake-${shakeNonce}`}
        className={`rounded-2xl bg-white/90 border border-[#D4DCE5] p-4 sm:p-6 shadow-xs ${
          shakeNonce > 0 ? 'anim-shake' : ''
        }`}
      >
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr_auto_1fr] items-stretch gap-2.5 sm:gap-3 lg:gap-1.5">
          {/* START ANCHOR */}
          <div
            className="min-h-[84px] sm:min-h-[96px] rounded-xl bg-[#141B24] text-white px-3 py-2.5 flex flex-col justify-between shadow-sm"
            aria-label={`Start Anchor: ${puzzle.startAnchor}`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#94A3B8]">
              <span>START</span>
              <span>{puzzle.startAnchor.length}L</span>
            </div>
            <div className="text-center font-bold tracking-wider text-base sm:text-lg text-white">
              {puzzle.startAnchor}
            </div>
            <div className="text-[10px] text-center text-[#94A3B8] tracking-wide">
              Anchor
            </div>
          </div>

          {/* Link 0 Connector (Desktop) */}
          <LinkConnector
            confirmed={isLinkConfirmed(0)}
            compound={puzzle.links[0].compound}
            hintActive={session.hints.tier2Used && session.hints.tier2LinkIndex === 0}
          />

          {/* 4 INTERACTIVE BRIDGE SLOTS */}
          {([0, 1, 2, 3] as const).map((slotIdx) => {
            const tileId = session.slots[slotIdx];
            const tile = tileId ? tileById.get(tileId) ?? null : null;
            const locked = session.lockedSlots[slotIdx];
            const verdict = session.slotVerdicts[slotIdx];
            const isTargetable =
              !locked && session.status === 'in_progress' && selectedTileId !== null;
            const isDragOver = dragOverSlot === slotIdx && !locked;

            let cardClasses =
              'bg-[#E7ECF1] border-2 border-dashed border-[#B8C4D2] text-[#64748B] hover:border-[#1B4D89]/60';
            if (tile) {
              if (locked || verdict === 'correct') {
                cardClasses =
                  'bg-[#E8F5EF] border-2 border-[#157A54] text-[#0E4F37] tile-locked-shadow';
              } else if (verdict === 'misplaced') {
                cardClasses =
                  'bg-[#FDF4E3] border-2 border-[#B56E11] text-[#7A4707] tile-misplaced-shadow';
              } else {
                cardClasses =
                  'bg-white border border-[#CBD5E1] text-[#141B24] tile-card-shadow hover:-translate-y-0.5';
              }
            } else if (isDragOver || isTargetable) {
              cardClasses =
                'bg-[#EBF2FA] border-2 border-dashed border-[#1B4D89] text-[#1B4D89]';
            }

            const animClass =
              flipNonce > 0 && tile
                ? 'anim-flip'
                : lastPlacedSlot === slotIdx && tile
                  ? 'anim-place'
                  : '';

            const slotAriaLabel = tile
              ? `Slot ${slotIdx + 1}: ${tile.word}${locked ? ', Locked correct' : verdict === 'misplaced' ? ', Misplaced, click to remove or swap' : ', click to remove'}`
              : `Slot ${slotIdx + 1}: Empty${selectedTileId ? ', click to place selected tile' : ''}`;

            return (
              <React.Fragment key={slotIdx}>
                <button
                  type="button"
                  data-testid={`chain-slot-${slotIdx + 1}`}
                  aria-label={slotAriaLabel}
                  disabled={locked || session.status !== 'in_progress'}
                  onClick={() => onSlotClick(slotIdx)}
                  onDragOver={(e) => {
                    if (locked || session.status !== 'in_progress') return;
                    e.preventDefault();
                    setDragOverSlot(slotIdx);
                  }}
                  onDragLeave={() => setDragOverSlot(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverSlot(null);
                    if (locked || session.status !== 'in_progress') return;
                    const droppedTileId = e.dataTransfer.getData('text/plain');
                    if (droppedTileId) {
                      onDropTileOnSlot(droppedTileId, slotIdx);
                    }
                  }}
                  style={
                    flipNonce > 0 && tile
                      ? { animationDelay: `${slotIdx * 80}ms` }
                      : undefined
                  }
                  className={`min-h-[84px] sm:min-h-[96px] rounded-xl px-3 py-2.5 flex flex-col justify-between text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] ${cardClasses} ${animClass} ${
                    locked || session.status !== 'in_progress'
                      ? 'cursor-default'
                      : 'cursor-pointer'
                  }`}
                >
                  <div className="flex items-center justify-between w-full text-[11px] font-mono-tabular">
                    <span className={tile ? 'opacity-75 font-semibold' : 'font-semibold'}>
                      SLOT {slotIdx + 1}
                    </span>
                    {tile ? (
                      <span className="font-semibold">
                        {SUIT_META[tile.suit].glyph} {tile.word.length}L
                      </span>
                    ) : (
                      <span className="opacity-65">Open</span>
                    )}
                  </div>

                  <div className="text-center font-bold tracking-wider text-base sm:text-lg leading-tight py-0.5">
                    {tile ? (
                      tile.word
                    ) : (
                      <span className="text-xs font-medium tracking-normal opacity-75">
                        {isTargetable ? 'Place here' : 'Drop tile'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-1 text-[11px] font-medium h-4">
                    {locked ? (
                      <span className="inline-flex items-center gap-1 text-[#157A54] font-semibold">
                        <span aria-hidden="true">✓</span> Locked
                      </span>
                    ) : verdict === 'misplaced' ? (
                      <span className="inline-flex items-center gap-1 text-[#9A5B0B] font-semibold">
                        <span aria-hidden="true">⇄</span> Move slot
                      </span>
                    ) : tile ? (
                      <span className="text-[#64748B] text-[10px]">Click to lift</span>
                    ) : (
                      <span className="text-[10px] opacity-60">Bridge {slotIdx + 1}</span>
                    )}
                  </div>
                </button>

                {/* Connector after slotIdx (links 1, 2, 3, 4) */}
                <LinkConnector
                  confirmed={isLinkConfirmed(slotIdx + 1)}
                  compound={puzzle.links[slotIdx + 1].compound}
                  hintActive={
                    session.hints.tier2Used && session.hints.tier2LinkIndex === slotIdx + 1
                  }
                />
              </React.Fragment>
            );
          })}

          {/* END ANCHOR */}
          <div
            className="min-h-[84px] sm:min-h-[96px] rounded-xl bg-[#141B24] text-white px-3 py-2.5 flex flex-col justify-between shadow-sm"
            aria-label={`Finish Anchor: ${puzzle.endAnchor}`}
          >
            <div className="flex items-center justify-between text-[11px] font-mono-tabular text-[#94A3B8]">
              <span>FINISH</span>
              <span>{puzzle.endAnchor.length}L</span>
            </div>
            <div className="text-center font-bold tracking-wider text-base sm:text-lg text-white">
              {puzzle.endAnchor}
            </div>
            <div className="text-[10px] text-center text-[#94A3B8] tracking-wide">
              Anchor
            </div>
          </div>
        </div>

        {/* Verified compounds strip when at least one adjacent link is locked */}
        {(() => {
          const confirmedCompounds = puzzle.links
            .filter((_, idx) => isLinkConfirmed(idx))
            .map((l) => l.compound);
          if (confirmedCompounds.length === 0) return null;
          return (
            <div className="mt-3.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#157A54]">
              <span className="font-semibold tracking-wide text-[11px]">VERIFIED LINKS:</span>
              {confirmedCompounds.map((comp, i) => (
                <React.Fragment key={comp}>
                  <span className="font-mono-tabular font-semibold">{comp}</span>
                  {i < confirmedCompounds.length - 1 && (
                    <span className="text-[#94A3B8]" aria-hidden="true">
                      ·
                    </span>
                  )}
                </React.Fragment>
              ))}
            </div>
          );
        })()}

        {/* Confirmed compound links strip (compact, readable on all screens including mobile) */}
        <div className="mt-4 pt-3.5 border-t border-[#E6ECF2] flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Two verified Tile-Logic Clues */}
          <div className="flex flex-col gap-1 min-w-0">
            <div className="text-[11px] font-semibold tracking-wider text-[#64748B]">
              TILE-LOGIC CLUES
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-x-4 gap-y-1 text-xs sm:text-[13px] text-[#334155]">
              <span>1. {puzzle.logicClues[0]}</span>
              <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <span>2. {puzzle.logicClues[1]}</span>
            </div>

            {/* Tier 2 Revealed Semantic Bridge Clue */}
            {session.hints.tier2Used && session.hints.tier2LinkIndex !== null && (
              <div
                data-testid="tier2-clue-banner"
                className="mt-1.5 px-3 py-1.5 rounded-lg bg-[#FDF4E3] border border-[#E5C185] text-xs sm:text-[13px] text-[#7A4707]"
              >
                <span className="font-semibold">
                  Bridge Clue ({formatLinkSpan(session.hints.tier2LinkIndex)}):
                </span>{' '}
                {puzzle.links[session.hints.tier2LinkIndex].clue}
              </div>
            )}
          </div>

          {/* Board Action Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {session.status === 'in_progress' ? (
              <>
                <button
                  type="button"
                  onClick={onUndo}
                  disabled={!hasUnlockedTile}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold text-[#334155] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
                >
                  Undo
                </button>
                <button
                  type="button"
                  onClick={onClearUnlocked}
                  disabled={!hasUnlockedTile}
                  className="min-h-[42px] px-3.5 py-2 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold text-[#334155] transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
                >
                  Clear
                </button>
                <button
                  type="button"
                  data-testid="check-chain-btn"
                  onClick={onSubmitChain}
                  className={`min-h-[42px] px-5 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] ${
                    canSubmit
                      ? 'bg-[#1B4D89] hover:bg-[#153D6E] active:translate-y-[1px] text-white shadow-xs'
                      : 'bg-[#DCE3EC] text-[#64748B] hover:bg-[#D2DBE7]'
                  }`}
                >
                  Check Chain
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onViewResults}
                className="min-h-[42px] px-5 py-2 rounded-lg bg-[#157A54] hover:bg-[#116344] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#157A54]"
              >
                View Result &amp; Share
              </button>
            )}
          </div>
        </div>

        {/* Live accessible feedback line */}
        {feedbackMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mt-2.5 text-xs font-medium text-[#1B4D89]"
          >
            {feedbackMessage}
          </div>
        )}
      </div>
    </section>
  );
};

interface LinkConnectorProps {
  confirmed: boolean;
  compound: string;
  hintActive: boolean;
}

const LinkConnector: React.FC<LinkConnectorProps> = ({
  confirmed,
  compound,
  hintActive,
}) => {
  return (
    <div
      className="hidden lg:flex flex-col items-center justify-center w-6 shrink-0"
      title={confirmed ? `Verified compound: ${compound}` : 'Compound word link'}
    >
      <svg
        viewBox="0 0 24 24"
        className="w-5 h-5"
        fill="none"
        aria-hidden="true"
      >
        <line
          x1="2"
          y1="12"
          x2="22"
          y2="12"
          stroke={confirmed ? '#157A54' : hintActive ? '#B56E11' : '#CBD5E1'}
          strokeWidth={confirmed ? '2.5' : '2'}
          strokeLinecap="round"
        />
        <circle
          cx="12"
          cy="12"
          r={confirmed ? '4.5' : '3'}
          fill={confirmed ? '#157A54' : hintActive ? '#FDF4E3' : '#FFFFFF'}
          stroke={confirmed ? '#157A54' : hintActive ? '#B56E11' : '#94A3B8'}
          strokeWidth="1.8"
        />
      </svg>
    </div>
  );
};
