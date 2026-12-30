import { useCallback, useEffect, useMemo, useState } from 'react';
import { ChainBoard } from './components/ChainBoard';
import { GameHud } from './components/GameHud';
import { OutcomeModal } from './components/OutcomeModal';
import { TileTrayAndHints } from './components/TileTrayAndHints';
import { TitleScreen } from './components/TitleScreen';
import {
  ArchiveModal,
  PauseModal,
  RulesModal,
  StatsModal,
} from './components/UtilityModals';
import { soundFX } from './game/audio';
import {
  applyHintTier1,
  applyHintTier2,
  applyHintTier3,
  canSubmitChain,
  clearUnlockedSlots,
  countHintsUsed,
  createInitialSession,
  evaluateChainAttempt,
  formatLinkSpan,
  getDailyPuzzle,
  getDateKey,
  getPuzzleById,
  placeTileInSlot,
  recordCompletedPuzzle,
  removeLastUnlockedTile,
  removeTileFromSlot,
} from './game/engine';
import {
  clearPuzzleSession,
  loadMutedPreference,
  loadPlayerStats,
  loadSavedSessions,
  saveMutedPreference,
  savePlayerStats,
  savePuzzleSession,
} from './game/storage';
import type { GameScreenState, PlayerStats, PuzzleSessionState } from './game/types';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const dailyPuzzle = useMemo(() => getDailyPuzzle(), []);
  const todayKey = useMemo(() => getDateKey(), []);

  const [stats, setStats] = useState<PlayerStats>(() => loadPlayerStats());
  const [muted, setMuted] = useState<boolean>(() => {
    const initial = loadMutedPreference();
    soundFX.setMuted(initial);
    return initial;
  });

  const [activePuzzleId, setActivePuzzleId] = useState<string>(dailyPuzzle.id);
  const activePuzzle = useMemo(() => getPuzzleById(activePuzzleId), [activePuzzleId]);

  const [session, setSession] = useState<PuzzleSessionState>(() => {
    const saved = loadSavedSessions()[dailyPuzzle.id];
    return saved ?? createInitialSession(dailyPuzzle, true);
  });

  const [screen, setScreen] = useState<GameScreenState>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const [showOutcomeModal, setShowOutcomeModal] = useState(false);
  const [showStatsModal, setShowStatsModal] = useState(false);
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);

  const [selectedTileId, setSelectedTileId] = useState<string | null>(null);
  const [flipNonce, setFlipNonce] = useState(0);
  const [shakeNonce, setShakeNonce] = useState(0);
  const [lastPlacedSlot, setLastPlacedSlot] = useState<number | null>(null);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Sync document.body.dataset.state with the active game screen state
  useEffect(() => {
    const effectiveState: GameScreenState =
      screen === 'playing' && showOutcomeModal ? 'gameover' : screen;
    document.body.dataset.state = effectiveState;
  }, [screen, showOutcomeModal]);

  // Persist session changes automatically
  useEffect(() => {
    savePuzzleSession(session);
  }, [session]);

  const dailySavedSession = useMemo(() => {
    if (session.puzzleId === dailyPuzzle.id) return session;
    return loadSavedSessions()[dailyPuzzle.id] ?? null;
  }, [session, dailyPuzzle.id]);

  const finalizeRunIfNeeded = useCallback(
    (nextSession: PuzzleSessionState) => {
      if (nextSession.status === 'in_progress') return;
      const won = nextSession.status === 'won';
      if (won) {
        soundFX.playVictory();
      } else {
        soundFX.playDefeat();
      }

      setStats((prev) => {
        const updated = recordCompletedPuzzle(
          prev,
          nextSession.puzzleId,
          nextSession.isDaily,
          todayKey,
          won,
          nextSession.attempts.length,
          countHintsUsed(nextSession.hints)
        );
        savePlayerStats(updated);
        return updated;
      });

      window.setTimeout(() => {
        setShowOutcomeModal(true);
      }, 420);
    },
    [todayKey]
  );

  const handleStartDaily = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const saved = loadSavedSessions()[dailyPuzzle.id];
    const targetSession = saved ?? createInitialSession(dailyPuzzle, true);
    setActivePuzzleId(dailyPuzzle.id);
    setSession(targetSession);
    setSelectedTileId(null);
    setFeedbackMessage(null);
    setScreen('playing');
    setShowOutcomeModal(targetSession.status !== 'in_progress');
  }, [dailyPuzzle]);

  const handleSelectPuzzle = useCallback(
    (puzzleId: string) => {
      const targetPuzzle = getPuzzleById(puzzleId);
      const isDaily = puzzleId === dailyPuzzle.id;
      const saved = loadSavedSessions()[puzzleId];
      const targetSession = saved ?? createInitialSession(targetPuzzle, isDaily);

      setActivePuzzleId(puzzleId);
      setSession(targetSession);
      setSelectedTileId(null);
      setFeedbackMessage(null);
      setFlipNonce(0);
      setShowArchiveModal(false);
      setScreen('playing');
      setShowOutcomeModal(targetSession.status !== 'in_progress');
    },
    [dailyPuzzle.id]
  );

  const handleRestartPuzzle = useCallback(() => {
    clearPuzzleSession(activePuzzle.id);
    const fresh = createInitialSession(activePuzzle, activePuzzle.id === dailyPuzzle.id);
    setSession(fresh);
    setSelectedTileId(null);
    setFeedbackMessage(null);
    setFlipNonce(0);
    setShakeNonce(0);
    setLastPlacedSlot(null);
    setShowOutcomeModal(false);
    setScreen('playing');
  }, [activePuzzle, dailyPuzzle.id]);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      saveMutedPreference(next);
      return next;
    });
  }, []);

  const handleTileClick = useCallback(
    (tileId: string) => {
      if (session.status !== 'in_progress') return;
      if (session.eliminatedTileIds.includes(tileId)) return;

      const existingSlot = session.slots.indexOf(tileId);
      if (existingSlot !== -1) {
        if (session.lockedSlots[existingSlot]) return;
        setSession((prev) => removeTileFromSlot(prev, existingSlot));
        setSelectedTileId(null);
        setFeedbackMessage(null);
        soundFX.playTileRemove();
        return;
      }

      // Auto-place into the first open unlocked slot if one exists; otherwise toggle selection for swap
      const firstEmpty = session.slots.findIndex((id, i) => id === null && !session.lockedSlots[i]);
      if (firstEmpty !== -1) {
        setSession((prev) => placeTileInSlot(prev, tileId, firstEmpty));
        setLastPlacedSlot(firstEmpty);
        setSelectedTileId(null);
        setFeedbackMessage(null);
        soundFX.playTilePlace(firstEmpty);
      } else {
        setSelectedTileId((prev) => (prev === tileId ? null : tileId));
        setFeedbackMessage('All 4 slots are full — click an unlocked slot to swap, or check your chain.');
        soundFX.playTilePlace(2);
      }
    },
    [session]
  );

  const handleSlotClick = useCallback(
    (slotIndex: number) => {
      if (session.status !== 'in_progress' || session.lockedSlots[slotIndex]) return;

      if (selectedTileId) {
        setSession((prev) => placeTileInSlot(prev, selectedTileId, slotIndex));
        setLastPlacedSlot(slotIndex);
        setSelectedTileId(null);
        setFeedbackMessage(null);
        soundFX.playTilePlace(slotIndex);
        return;
      }

      if (session.slots[slotIndex] !== null) {
        setSession((prev) => removeTileFromSlot(prev, slotIndex));
        setFeedbackMessage(null);
        soundFX.playTileRemove();
      }
    },
    [selectedTileId, session]
  );

  const handleDropTileOnSlot = useCallback(
    (tileId: string, slotIndex: number) => {
      if (session.status !== 'in_progress' || session.lockedSlots[slotIndex]) return;
      if (session.eliminatedTileIds.includes(tileId)) return;
      setSession((prev) => placeTileInSlot(prev, tileId, slotIndex));
      setLastPlacedSlot(slotIndex);
      setSelectedTileId(null);
      setFeedbackMessage(null);
      soundFX.playTilePlace(slotIndex);
    },
    [session]
  );

  const handleUndo = useCallback(() => {
    if (session.status !== 'in_progress') return;
    setSession((prev) => removeLastUnlockedTile(prev));
    setSelectedTileId(null);
    setFeedbackMessage(null);
    soundFX.playTileRemove();
  }, [session.status]);

  const handleClearUnlocked = useCallback(() => {
    if (session.status !== 'in_progress') return;
    setSession((prev) => clearUnlockedSlots(prev));
    setSelectedTileId(null);
    setFeedbackMessage(null);
    soundFX.playTileRemove();
  }, [session.status]);

  const handleSubmitChain = useCallback(() => {
    if (session.status !== 'in_progress') return;
    if (!canSubmitChain(session)) {
      setShakeNonce((n) => n + 1);
      setFeedbackMessage('Fill all 4 bridge slots before checking the chain.');
      soundFX.playInvalidTap();
      return;
    }

    const evaluated = evaluateChainAttempt(activePuzzle, session);
    const latest = evaluated.attempts[evaluated.attempts.length - 1];
    if (latest) {
      latest.verdicts.forEach((v, idx) => soundFX.playFlipVerdict(v, idx));
    }

    setSession(evaluated);
    setSelectedTileId(null);
    setFlipNonce((n) => n + 1);

    if (evaluated.status === 'won') {
      setFeedbackMessage('Every compound link verified — chain complete!');
    } else if (evaluated.status === 'lost') {
      setFeedbackMessage('No attempts remaining — opening chain breakdown.');
    } else if (latest) {
      const exactCount = latest.verdicts.filter((v) => v === 'correct').length;
      const misplacedCount = latest.verdicts.filter((v) => v === 'misplaced').length;
      const decoyCount = latest.verdicts.filter((v) => v === 'decoy').length;
      setFeedbackMessage(
        `Attempt #${latest.attemptNumber}: ${exactCount} locked · ${misplacedCount} misplaced · ${decoyCount} decoy eliminated.`
      );
    }

    finalizeRunIfNeeded(evaluated);
  }, [activePuzzle, finalizeRunIfNeeded, session]);

  const handleUseHintTier1 = useCallback(() => {
    if (session.status !== 'in_progress' || session.hints.tier1Used) return;
    const next = applyHintTier1(activePuzzle, session);
    setSession(next);
    setSelectedTileId(null);
    soundFX.playHint(1);
    const eliminatedWord = activePuzzle.tiles.find(
      (t) => t.id === next.hints.tier1EliminatedTileId
    )?.word;
    setFeedbackMessage(
      eliminatedWord
        ? `Tier 1 Hint: ${eliminatedWord} is a decoy and has been eliminated.`
        : 'Tier 1 Hint: Both decoys were already eliminated.'
    );
  }, [activePuzzle, session]);

  const handleUseHintTier2 = useCallback(() => {
    if (session.status !== 'in_progress' || session.hints.tier2Used) return;
    const next = applyHintTier2(activePuzzle, session);
    setSession(next);
    soundFX.playHint(2);
    if (next.hints.tier2LinkIndex !== null) {
      setFeedbackMessage(
        `Tier 2 Hint: Bridge clue revealed for ${formatLinkSpan(next.hints.tier2LinkIndex)}.`
      );
    }
  }, [activePuzzle, session]);

  const handleUseHintTier3 = useCallback(() => {
    if (session.status !== 'in_progress' || session.hints.tier3Used) return;
    const next = applyHintTier3(activePuzzle, session);
    setSession(next);
    setSelectedTileId(null);
    if (next.hints.tier3LockedSlotIndex !== null) {
      setLastPlacedSlot(next.hints.tier3LockedSlotIndex);
      setFeedbackMessage(
        `Tier 3 Hint: Locked the exact tile into Slot ${next.hints.tier3LockedSlotIndex + 1}.`
      );
    }
    soundFX.playHint(3);
    finalizeRunIfNeeded(next);
  }, [activePuzzle, finalizeRunIfNeeded, session]);

  const handleNextAvailableHint = useCallback(() => {
    if (session.status !== 'in_progress') return;
    if (!session.hints.tier1Used) {
      handleUseHintTier1();
    } else if (!session.hints.tier2Used) {
      handleUseHintTier2();
    } else if (!session.hints.tier3Used) {
      handleUseHintTier3();
    }
  }, [handleUseHintTier1, handleUseHintTier2, handleUseHintTier3, session]);

  // Unified keyboard handler for Title Screen, Active Play, and Pause
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      // Close utility overlays on Escape first
      if (e.key === 'Escape') {
        if (showRulesModal) {
          setShowRulesModal(false);
          return;
        }
        if (showStatsModal) {
          setShowStatsModal(false);
          return;
        }
        if (showArchiveModal) {
          setShowArchiveModal(false);
          return;
        }
        if (screen === 'playing' && !showOutcomeModal) {
          setScreen('paused');
          return;
        }
        if (screen === 'paused') {
          setScreen('playing');
          return;
        }
      }

      // Ignore shortcuts while utility dialogs are open
      if (showRulesModal || showStatsModal || showArchiveModal) return;

      // Title screen start handshake via Enter or Space
      if (screen === 'title') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartDaily();
        }
        return;
      }

      if (screen === 'paused') {
        if (e.key.toLowerCase() === 'p') {
          e.preventDefault();
          setScreen('playing');
        }
        return;
      }

      if (screen !== 'playing' || showOutcomeModal) return;

      const lower = e.key.toLowerCase();
      if (lower === 'm') {
        e.preventDefault();
        handleToggleMute();
      } else if (lower === 'p') {
        e.preventDefault();
        setScreen('paused');
      } else if (lower === 'h') {
        e.preventDefault();
        handleNextAvailableHint();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleUndo();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleSubmitChain();
      } else if (/^[1-6]$/.test(e.key)) {
        const idx = Number(e.key) - 1;
        const tile = activePuzzle.tiles[idx];
        if (tile) {
          e.preventDefault();
          handleTileClick(tile.id);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activePuzzle.tiles,
    handleNextAvailableHint,
    handleStartDaily,
    handleSubmitChain,
    handleTileClick,
    handleToggleMute,
    handleUndo,
    screen,
    showArchiveModal,
    showOutcomeModal,
    showRulesModal,
    showStatsModal,
  ]);

  return (
    <div className="min-h-screen w-full flex flex-col letterpress-paper text-[#141B24]">
      {screen === 'title' ? (
        <TitleScreen
          dailyPuzzle={dailyPuzzle}
          dailySession={dailySavedSession}
          stats={stats}
          onStartDaily={handleStartDaily}
          onOpenArchive={() => setShowArchiveModal(true)}
          onOpenRules={() => setShowRulesModal(true)}
        />
      ) : (
        <div className="min-h-screen flex flex-col">
          <GameHud
            puzzle={activePuzzle}
            session={session}
            stats={stats}
            muted={muted}
            onReturnTitle={() => {
              setShowOutcomeModal(false);
              setScreen('title');
            }}
            onOpenRules={() => setShowRulesModal(true)}
            onOpenStats={() => setShowStatsModal(true)}
            onOpenArchive={() => setShowArchiveModal(true)}
            onToggleMute={handleToggleMute}
            onPause={() => setScreen('paused')}
          />

          <main className="flex-1 w-full px-3 sm:px-6 py-4 sm:py-6 flex flex-col justify-center gap-4 sm:gap-5">
            <ChainBoard
              puzzle={activePuzzle}
              session={session}
              selectedTileId={selectedTileId}
              flipNonce={flipNonce}
              shakeNonce={shakeNonce}
              lastPlacedSlot={lastPlacedSlot}
              feedbackMessage={feedbackMessage}
              onSlotClick={handleSlotClick}
              onDropTileOnSlot={handleDropTileOnSlot}
              onSubmitChain={handleSubmitChain}
              onUndo={handleUndo}
              onClearUnlocked={handleClearUnlocked}
              onViewResults={() => setShowOutcomeModal(true)}
            />

            <TileTrayAndHints
              puzzle={activePuzzle}
              session={session}
              selectedTileId={selectedTileId}
              onTileClick={handleTileClick}
              onUseHintTier1={handleUseHintTier1}
              onUseHintTier2={handleUseHintTier2}
              onUseHintTier3={handleUseHintTier3}
            />
          </main>
        </div>
      )}

      {/* Focused Game State Modals */}
      {screen === 'paused' && (
        <PauseModal
          puzzle={activePuzzle}
          onResume={() => setScreen('playing')}
          onRestart={handleRestartPuzzle}
          onReturnTitle={() => {
            setShowOutcomeModal(false);
            setScreen('title');
          }}
        />
      )}

      {screen === 'playing' && showOutcomeModal && session.status !== 'in_progress' && (
        <OutcomeModal
          puzzle={activePuzzle}
          session={session}
          stats={stats}
          onReplay={handleRestartPuzzle}
          onOpenArchive={() => {
            setShowOutcomeModal(false);
            setShowArchiveModal(true);
          }}
          onCloseToBoard={() => setShowOutcomeModal(false)}
        />
      )}

      {showStatsModal && (
        <StatsModal stats={stats} onClose={() => setShowStatsModal(false)} />
      )}

      {showArchiveModal && (
        <ArchiveModal
          dailyPuzzleId={dailyPuzzle.id}
          activePuzzleId={activePuzzle.id}
          stats={stats}
          onSelectPuzzle={handleSelectPuzzle}
          onClose={() => setShowArchiveModal(false)}
        />
      )}

      {showRulesModal && <RulesModal onClose={() => setShowRulesModal(false)} />}
    </div>
  );
}
