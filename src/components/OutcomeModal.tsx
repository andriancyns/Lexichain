import React, { useState } from 'react';
import { countHintsUsed, generateSpoilerFreeGrid } from '../game/engine';
import type { PlayerStats, PuzzleDefinition, PuzzleSessionState } from '../game/types';

interface OutcomeModalProps {
  puzzle: PuzzleDefinition;
  session: PuzzleSessionState;
  stats: PlayerStats;
  onReplay: () => void;
  onOpenArchive: () => void;
  onCloseToBoard: () => void;
}

export const OutcomeModal: React.FC<OutcomeModalProps> = ({
  puzzle,
  session,
  stats,
  onReplay,
  onOpenArchive,
  onCloseToBoard,
}) => {
  const [copied, setCopied] = useState(false);

  const won = session.status === 'won';
  const hintsUsed = countHintsUsed(session.hints);
  const shareText = generateSpoilerFreeGrid(puzzle, session, stats.currentStreak);

  const handleCopyShare = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(shareText);
      } else {
        const ta = document.createElement('textarea');
        ta.value = shareText;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2600);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-[#141B24]/55 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="outcome-modal-title"
    >
      <div className="anim-modal w-full max-w-lg rounded-2xl bg-white border border-[#D4DCE5] shadow-xl p-6 sm:p-7 my-auto">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-mono-tabular font-semibold text-[#64748B]">
              Lexichain #{puzzle.number} · {puzzle.title}
            </p>
            <h2
              id="outcome-modal-title"
              className={`font-display text-2xl sm:text-3xl font-bold tracking-tight mt-0.5 ${
                won ? 'text-[#157A54]' : 'text-[#BE3144]'
              }`}
            >
              {won ? 'Chain Complete' : 'Out of Attempts'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Inspect board"
            onClick={onCloseToBoard}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#141B24] hover:bg-[#E7ECF1] transition-colors cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Complete 5-Compound Chain Breakdown */}
        <div className="rounded-xl bg-[#F3F5F7] border border-[#DCE3EC] p-3.5 mb-5">
          <div className="text-[11px] font-semibold tracking-wider text-[#64748B] mb-2">
            SOLVED COMPOUND CHAIN
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 text-xs sm:text-[13px] font-semibold text-[#141B24]">
            {puzzle.links.map((link, idx) => (
              <React.Fragment key={link.compound}>
                <span className="font-mono-tabular text-[#141B24]">{link.compound}</span>
                {idx < puzzle.links.length - 1 && (
                  <span className="text-[#94A3B8]" aria-hidden="true">
                    ·
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* 3 Tabular Mastery Metrics */}
        <div className="grid grid-cols-3 gap-2.5 mb-5">
          <div className="rounded-xl border border-[#DCE3EC] bg-white p-3 text-center">
            <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#141B24]">
              {won ? `${session.attempts.length}/${session.maxAttempts}` : `X/${session.maxAttempts}`}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">Attempts</div>
          </div>
          <div className="rounded-xl border border-[#DCE3EC] bg-white p-3 text-center">
            <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#141B24]">
              {hintsUsed}/3
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">Hints Used</div>
          </div>
          <div className="rounded-xl border border-[#DCE3EC] bg-white p-3 text-center">
            <div className="font-mono-tabular text-xl sm:text-2xl font-bold text-[#157A54]">
              {stats.currentStreak}
            </div>
            <div className="text-[11px] text-[#64748B] mt-0.5">Daily Streak</div>
          </div>
        </div>

        {/* Shareable Spoiler-Free Result Grid */}
        <div className="rounded-xl border border-[#CBD5E1] bg-[#F8FAFC] p-4 mb-5">
          <div className="flex items-center justify-between gap-2 mb-2">
            <span className="text-xs font-semibold text-[#141B24]">
              Spoiler-Free Result Grid
            </span>
            <span className="text-[11px] text-[#64748B]">Safe to share</span>
          </div>
          <pre
            data-testid="share-grid-preview"
            className="font-mono-tabular text-xs sm:text-[13px] leading-relaxed text-[#141B24] whitespace-pre-wrap select-all bg-white border border-[#E2E8F0] rounded-lg p-3 mb-3"
          >
            {shareText}
          </pre>
          <button
            type="button"
            data-testid="copy-share-btn"
            onClick={handleCopyShare}
            className={`w-full min-h-[44px] px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] ${
              copied
                ? 'bg-[#157A54] text-white'
                : 'bg-[#1B4D89] hover:bg-[#153D6E] text-white'
            }`}
          >
            {copied ? 'Copied to Clipboard ✓' : 'Copy Spoiler-Free Grid'}
          </button>
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={onOpenArchive}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#141B24] transition-colors cursor-pointer whitespace-nowrap"
          >
            Play Archive Puzzle
          </button>
          <button
            type="button"
            data-start="true"
            onClick={onReplay}
            className="flex-1 min-h-[44px] px-4 py-2.5 rounded-lg border border-[#CBD5E1] bg-white hover:bg-[#F8FAFC] text-sm font-semibold text-[#141B24] transition-colors cursor-pointer whitespace-nowrap"
          >
            {won ? 'Replay Puzzle' : 'Try Again'}
          </button>
        </div>
      </div>
    </div>
  );
};
