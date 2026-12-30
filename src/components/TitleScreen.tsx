import React, { useState } from 'react';
import type { PlayerStats, PuzzleDefinition, PuzzleSessionState } from '../game/types';

interface TitleScreenProps {
  dailyPuzzle: PuzzleDefinition;
  dailySession: PuzzleSessionState | null;
  stats: PlayerStats;
  onStartDaily: () => void;
  onOpenArchive: () => void;
  onOpenRules: () => void;
}

const TITLE_BG_SRC = '/src/assets/images/title_bg_1798592972086.jpg';

export const TitleScreen: React.FC<TitleScreenProps> = ({
  dailyPuzzle,
  dailySession,
  stats,
  onStartDaily,
  onOpenArchive,
  onOpenRules,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const hasStarted = Boolean(
    dailySession &&
      (dailySession.attempts.length > 0 ||
        dailySession.slots.some((s) => s !== null) ||
        dailySession.status !== 'in_progress')
  );
  const isCompleted = dailySession?.status === 'won' || dailySession?.status === 'lost';

  const startLabel = isCompleted
    ? 'View Today’s Result'
    : hasStarted
      ? 'Continue Daily Puzzle'
      : 'Play Daily Puzzle';

  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date());

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-[#ECEFF3] flex flex-col justify-between select-none">
      {/* Illustrated Key-Art Backdrop with resilient fallback */}
      <div className="pointer-events-none absolute inset-0 z-0">
        {!imgFailed ? (
          <img
            src={TITLE_BG_SRC}
            alt="Sunlit letterpress studio desk with ceramic tiles, brass ruler, and inkwell"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-right opacity-95"
          />
        ) : (
          <div className="h-full w-full letterpress-paper" />
        )}
        {/* Subtle left-side calm paper scrim to guarantee WCAG AA legibility across all screen widths */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, rgba(243,245,247,0.96) 0%, rgba(243,245,247,0.90) 46%, rgba(243,245,247,0.28) 72%, rgba(243,245,247,0.06) 100%)',
          }}
        />
      </div>

      {/* Main Asymmetric Hero Content sitting strictly in the left 55% negative space */}
      <div className="relative z-10 flex-1 flex items-center px-6 sm:px-12 lg:px-20 py-10">
        <div className="w-full max-w-xl">
          {/* Quiet unboxed edition metadata line */}
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-[#475569] mb-5">
            <span className="font-mono-tabular text-[#141B24] font-semibold">
              Daily #{dailyPuzzle.number}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formattedDate}</span>
            {stats.currentStreak > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular text-[#157A54] font-semibold">
                  {stats.currentStreak}-Day Streak
                </span>
              </>
            )}
          </div>

          {/* Bespoke inline SVG Title Lockup */}
          <div className="mb-5">
            <svg
              viewBox="0 0 420 96"
              className="w-full max-w-[380px] h-auto overflow-visible"
              role="img"
              aria-label="Lexichain"
            >
              {/* Interlocking twin letterpress tile emblem */}
              <g transform="translate(2, 12)">
                <rect
                  x="0"
                  y="4"
                  width="36"
                  height="36"
                  rx="6"
                  fill="#141B24"
                />
                <text
                  x="18"
                  y="28"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="20"
                >
                  L
                </text>
                <rect
                  x="26"
                  y="32"
                  width="36"
                  height="36"
                  rx="6"
                  fill="#FFFFFF"
                  stroke="#1B4D89"
                  strokeWidth="2.5"
                />
                <text
                  x="44"
                  y="56"
                  textAnchor="middle"
                  fill="#1B4D89"
                  fontFamily="Fraunces, Georgia, serif"
                  fontWeight="700"
                  fontSize="20"
                >
                  C
                </text>
                {/* Brass link pin connecting the two tiles */}
                <line
                  x1="34"
                  y1="30"
                  x2="28"
                  y2="36"
                  stroke="#B56E11"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <circle cx="31" cy="33" r="3.5" fill="#B56E11" />
              </g>

              {/* Editorial Serif Wordmark */}
              <text
                x="78"
                y="56"
                fill="#141B24"
                fontFamily="Fraunces, Georgia, serif"
                fontWeight="700"
                fontSize="52"
                letterSpacing="-1.2"
              >
                Lexichain
              </text>
              <line
                x1="78"
                y1="72"
                x2="352"
                y2="72"
                stroke="#CBD5E1"
                strokeWidth="1.5"
              />
              <text
                x="78"
                y="90"
                fill="#475569"
                fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                fontWeight="500"
                fontSize="13"
                letterSpacing="0.4"
              >
                Daily Word-Chain &amp; Tile-Logic Puzzle
              </text>
            </svg>
          </div>

          <p className="text-[15px] sm:text-base leading-relaxed text-[#334155] max-w-md mb-7">
            Bridge two anchor words using four letterpress tiles, dodge two red-herring decoys, and
            deduce every compound link in five attempts.
          </p>

          {/* Compact tactile visual mechanic preview */}
          <div
            className="inline-flex items-center gap-1.5 sm:gap-2 mb-8 py-2.5 px-3.5 rounded-xl bg-white/90 border border-[#D4DCE5] shadow-xs"
            aria-label="Example chain: Sun connects to Flower connects to Pot"
          >
            <span className="px-2.5 py-1 rounded-md bg-[#141B24] text-white font-mono-tabular text-xs font-semibold tracking-wide">
              SUN
            </span>
            <span className="text-[#94A3B8] text-xs" aria-hidden="true">
              →
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#E8F5EF] border border-[#157A54]/40 text-[#115E41] font-mono-tabular text-xs font-semibold tracking-wide">
              FLOWER
            </span>
            <span className="text-[#94A3B8] text-xs" aria-hidden="true">
              →
            </span>
            <span className="px-2.5 py-1 rounded-md bg-[#E8F5EF] border border-[#157A54]/40 text-[#115E41] font-mono-tabular text-xs font-semibold tracking-wide">
              POT
            </span>
            <span className="hidden sm:inline text-xs text-[#64748B] pl-1.5">
              Sunflower · Flowerpot
            </span>
          </div>

          {/* Primary + Secondary CTAs (<= 3 menu actions total) */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              data-start="true"
              onClick={onStartDaily}
              className="min-h-[48px] px-7 py-3 rounded-lg bg-[#1B4D89] hover:bg-[#153D6E] active:translate-y-[1px] text-white text-sm sm:text-[15px] font-semibold tracking-tight transition-all duration-150 shadow-sm cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89]"
            >
              {startLabel}
            </button>

            <button
              type="button"
              onClick={onOpenArchive}
              className="min-h-[48px] px-5 py-3 rounded-lg bg-white/95 hover:bg-white border border-[#CBD5E1] text-[#141B24] text-sm font-semibold transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89]"
            >
              Puzzle Archive
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              className="min-h-[48px] px-4 py-3 rounded-lg text-[#475569] hover:text-[#141B24] hover:bg-white/70 text-sm font-medium transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89]"
            >
              How to Play
            </button>
          </div>
        </div>
      </div>

      {/* Single flat borderless control hint line in the bottom safe margin */}
      <div className="relative z-10 px-6 sm:px-12 lg:px-20 pb-5 pt-2">
        <p className="text-xs text-[#64748B] font-mono-tabular tracking-tight">
          Enter Start · 1–6 Place Tile · Backspace Undo · H Hint · Esc Pause
        </p>
      </div>
    </main>
  );
};
