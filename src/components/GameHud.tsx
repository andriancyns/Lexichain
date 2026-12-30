import React from 'react';
import type { PlayerStats, PuzzleDefinition, PuzzleSessionState } from '../game/types';

interface GameHudProps {
  puzzle: PuzzleDefinition;
  session: PuzzleSessionState;
  stats: PlayerStats;
  muted: boolean;
  onReturnTitle: () => void;
  onOpenRules: () => void;
  onOpenStats: () => void;
  onOpenArchive: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({
  puzzle,
  session,
  stats,
  muted,
  onReturnTitle,
  onOpenRules,
  onOpenStats,
  onOpenArchive,
  onToggleMute,
  onPause,
}) => {
  const attemptsLeft = Math.max(0, session.maxAttempts - session.attempts.length);

  return (
    <header className="w-full h-14 px-3 sm:px-6 bg-white/95 border-b border-[#D4DCE5] flex items-center justify-between gap-2 sm:gap-3 shrink-0 z-20">
      {/* Left: Brand mark + Active Puzzle Edition */}
      <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0">
        <button
          type="button"
          tabIndex={-1}
          onClick={(e) => {
            e.currentTarget.blur();
            onReturnTitle();
          }}
          aria-label="Lexichain — Return to Title Screen"
          className="flex items-center gap-2 text-left group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B4D89] rounded-md shrink-0"
        >
          <svg
            viewBox="0 0 28 28"
            className="w-7 h-7 shrink-0"
            aria-hidden="true"
          >
            <rect x="1" y="1" width="15" height="15" rx="3" fill="#141B24" />
            <text
              x="8.5"
              y="11.5"
              textAnchor="middle"
              fill="#FFFFFF"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="700"
              fontSize="9"
            >
              L
            </text>
            <rect
              x="12"
              y="12"
              width="15"
              height="15"
              rx="3"
              fill="#FFFFFF"
              stroke="#1B4D89"
              strokeWidth="2"
            />
            <text
              x="19.5"
              y="22.5"
              textAnchor="middle"
              fill="#1B4D89"
              fontFamily="Fraunces, Georgia, serif"
              fontWeight="700"
              fontSize="9"
            >
              C
            </text>
          </svg>
          <span className="hidden sm:inline font-display font-bold text-lg tracking-tight text-[#141B24] group-hover:text-[#1B4D89] transition-colors whitespace-nowrap">
            Lexichain
          </span>
        </button>

        <div className="hidden md:flex items-center gap-2 text-xs text-[#64748B] truncate">
          <span aria-hidden="true">/</span>
          <span className="font-mono-tabular font-semibold text-[#141B24] whitespace-nowrap">
            #{puzzle.number}
          </span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{puzzle.title}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap text-[#475569]">
            {session.isDaily ? 'Daily' : 'Archive'}
          </span>
        </div>
      </div>

      {/* Center: Live Attempts Socket Pips & Streak */}
      <div className="flex items-center gap-2 sm:gap-4 shrink-0">
        <div
          className="flex items-center gap-1.5 sm:gap-2"
          aria-label={`Attempts remaining: ${attemptsLeft} of ${session.maxAttempts}`}
        >
          <span className="hidden lg:inline text-[11px] font-semibold tracking-wider text-[#64748B]">
            ATTEMPTS
          </span>
          <div className="flex items-center gap-1" role="presentation">
            {Array.from({ length: session.maxAttempts }).map((_, idx) => {
              const isRemaining = idx < attemptsLeft;
              return (
                <svg
                  key={idx}
                  viewBox="0 0 16 16"
                  className="w-3.5 h-3.5 sm:w-4 sm:h-4 transition-transform duration-150"
                  aria-hidden="true"
                >
                  <rect
                    x="1.5"
                    y="1.5"
                    width="13"
                    height="13"
                    rx="3"
                    fill={isRemaining ? '#1B4D89' : '#E7ECF1'}
                    stroke={isRemaining ? '#143863' : '#CBD5E1'}
                    strokeWidth="1.5"
                  />
                  {isRemaining && (
                    <rect
                      x="4"
                      y="3.5"
                      width="8"
                      height="2"
                      rx="1"
                      fill="#FFFFFF"
                      fillOpacity="0.35"
                    />
                  )}
                </svg>
              );
            })}
          </div>
          <span
            className="font-mono-tabular text-xs font-semibold text-[#141B24]"
            data-testid="attempts-readout"
          >
            {attemptsLeft}/{session.maxAttempts}
          </span>
        </div>

        <span className="hidden sm:inline text-[#CBD5E1]" aria-hidden="true">
          |
        </span>

        <div
          className="hidden sm:flex items-center gap-1.5 text-xs"
          aria-label={`Current daily streak: ${stats.currentStreak}`}
        >
          <span className="text-[#64748B] font-medium">Streak</span>
          <span
            className="font-mono-tabular font-semibold text-[#157A54]"
            data-testid="streak-readout"
          >
            {stats.currentStreak}
          </span>
        </div>
      </div>

      {/* Right: Compact Square Utility Controls */}
      <div className="flex items-center gap-0.5 sm:gap-1.5 shrink-0">
        <button
          type="button"
          tabIndex={-1}
          aria-label="How to Play"
          title="How to Play"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenRules();
          }}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#475569] hover:text-[#141B24] hover:bg-[#E7ECF1] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
        >
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="12" cy="12" r="9.5" />
            <path d="M9.5 9.25a2.5 2.5 0 0 1 4.8.9c0 1.6-2.3 2.1-2.3 3.35" />
            <circle cx="12" cy="17" r="0.6" fill="currentColor" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Statistics"
          title="Statistics"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenStats();
          }}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#475569] hover:text-[#141B24] hover:bg-[#E7ECF1] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
        >
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="12" width="4.5" height="8.5" rx="1" />
            <rect x="9.75" y="4.5" width="4.5" height="16" rx="1" />
            <rect x="16.5" y="8.5" width="4.5" height="12" rx="1" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Puzzle Archive"
          title="Puzzle Archive"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenArchive();
          }}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#475569] hover:text-[#141B24] hover:bg-[#E7ECF1] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
        >
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3.5" y="4.5" width="17" height="16" rx="2" />
            <line x1="3.5" y1="9.5" x2="20.5" y2="9.5" />
            <line x1="8.5" y1="3" x2="8.5" y2="6" />
            <line x1="15.5" y1="3" x2="15.5" y2="6" />
          </svg>
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label={muted ? 'Unmute Sound (M)' : 'Mute Sound (M)'}
          title={muted ? 'Unmute (M)' : 'Mute (M)'}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMute();
          }}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#475569] hover:text-[#141B24] hover:bg-[#E7ECF1] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
        >
          {muted ? (
            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H3v6h3l5 4V5z" />
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M11 5L6 9H3v6h3l5 4V5z" />
              <path d="M15.5 8.5a5 5 0 0 1 0 7" />
              <path d="M18.8 5.8a9 9 0 0 1 0 12.4" />
            </svg>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          aria-label="Pause Game (P)"
          title="Pause (P)"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center text-[#475569] hover:text-[#141B24] hover:bg-[#E7ECF1] transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1B4D89]"
        >
          <svg viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="6.5" y="5" width="3.8" height="14" rx="1" />
            <rect x="13.7" y="5" width="3.8" height="14" rx="1" />
          </svg>
        </button>
      </div>
    </header>
  );
};
