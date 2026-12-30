import test from 'node:test';
import assert from 'node:assert/strict';
import { PUZZLES } from './puzzles';
import {
  applyHintTier1,
  applyHintTier2,
  applyHintTier3,
  canSubmitChain,
  clearUnlockedSlots,
  countHintsUsed,
  createInitialSession,
  createInitialStats,
  evaluateChainAttempt,
  formatLinkSpan,
  generateSpoilerFreeGrid,
  getDailyPuzzle,
  placeTileInSlot,
  recordCompletedPuzzle,
  removeLastUnlockedTile,
  removeTileFromSlot,
} from './engine';

test('all 14 puzzles have valid structure, unique IDs, 4 true tiles, 2 decoys, and 5 links', () => {
  assert.equal(PUZZLES.length, 14);
  const puzzleIds = new Set<string>();
  const puzzleNumbers = new Set<number>();

  for (const puzzle of PUZZLES) {
    assert.ok(!puzzleIds.has(puzzle.id), `Duplicate puzzle id ${puzzle.id}`);
    puzzleIds.add(puzzle.id);
    assert.ok(!puzzleNumbers.has(puzzle.number), `Duplicate puzzle number ${puzzle.number}`);
    puzzleNumbers.add(puzzle.number);

    assert.equal(puzzle.tiles.length, 6, `${puzzle.id} must have 6 tiles`);
    assert.equal(puzzle.solutionIds.length, 4, `${puzzle.id} must have 4 solution IDs`);
    assert.equal(puzzle.links.length, 5, `${puzzle.id} must have 5 chain links`);
    assert.equal(puzzle.logicClues.length, 2, `${puzzle.id} must have 2 logic clues`);

    const tileMap = new Map(puzzle.tiles.map((t) => [t.id, t]));
    assert.equal(tileMap.size, 6, `${puzzle.id} must have 6 unique tile IDs`);

    const decoys = puzzle.tiles.filter((t) => t.isDecoy);
    const nonDecoys = puzzle.tiles.filter((t) => !t.isDecoy);
    assert.equal(decoys.length, 2, `${puzzle.id} must have 2 decoys`);
    assert.equal(nonDecoys.length, 4, `${puzzle.id} must have 4 non-decoys`);

    for (const solId of puzzle.solutionIds) {
      const tile = tileMap.get(solId);
      assert.ok(tile, `${puzzle.id} solution ID ${solId} missing from tiles`);
      assert.equal(tile.isDecoy, false, `${puzzle.id} solution ID ${solId} marked as decoy`);
    }
  }
});

test('daily puzzle selection is deterministic and starts on #142 for 2026-12-29', () => {
  const launchDay = getDailyPuzzle(new Date(2026, 11, 29));
  assert.equal(launchDay.number, 142);

  const nextDay = getDailyPuzzle(new Date(2026, 11, 30));
  assert.equal(nextDay.number, 141);
});

test('tile placement, swapping, undo, and evaluation verdicts work accurately', () => {
  const puzzle = PUZZLES[0]; // SUN -> FLOWER -> POT -> HOLE -> PUNCH -> LINE
  let session = createInitialSession(puzzle, true);
  assert.equal(canSubmitChain(session), false);

  // Place: slot0 = flower (correct), slot1 = light (decoy), slot2 = punch (misplaced), slot3 = pot (misplaced)
  session = placeTileInSlot(session, 'flower', 0);
  session = placeTileInSlot(session, 'light', 1);
  session = placeTileInSlot(session, 'punch', 2);
  session = placeTileInSlot(session, 'pot', 3);
  assert.equal(canSubmitChain(session), true);

  session = evaluateChainAttempt(puzzle, session);
  assert.equal(session.attempts.length, 1);
  assert.deepEqual(session.attempts[0].verdicts, ['correct', 'decoy', 'misplaced', 'misplaced']);
  assert.equal(session.lockedSlots[0], true);
  assert.equal(session.lockedSlots[1], false);
  assert.equal(session.slots[0], 'flower');
  assert.equal(session.slots[1], null); // decoy cleared
  assert.ok(session.eliminatedTileIds.includes('light'));
  assert.equal(session.status, 'in_progress');

  // Cannot remove locked slot 0
  const afterBlockedRemove = removeTileFromSlot(session, 0);
  assert.equal(afterBlockedRemove.slots[0], 'flower');

  // Clear unlocked slots keeps slot 0 locked
  session = clearUnlockedSlots(session);
  assert.deepEqual(session.slots, ['flower', null, null, null]);

  // Solve on Attempt 2
  session = placeTileInSlot(session, 'pot');
  session = placeTileInSlot(session, 'hole');
  session = placeTileInSlot(session, 'punch');
  session = evaluateChainAttempt(puzzle, session);
  assert.equal(session.status, 'won');
  assert.equal(session.attempts.length, 2);
  assert.deepEqual(session.attempts[1].verdicts, ['correct', 'correct', 'correct', 'correct']);
  assert.deepEqual(session.attempts[1].linksValid, [true, true, true, true, true]);
});

test('three-tier hint system escalates cleanly from decoy elimination to bridge clue to locked tile', () => {
  const puzzle = PUZZLES[0];
  let session = createInitialSession(puzzle, true);

  // Tier 1 eliminates one decoy
  session = applyHintTier1(puzzle, session);
  assert.equal(session.hints.tier1Used, true);
  assert.ok(session.hints.tier1EliminatedTileId !== null);
  assert.equal(session.eliminatedTileIds.length, 1);
  assert.equal(countHintsUsed(session.hints), 1);

  // Tier 2 reveals earliest unsolved link clue (index 0)
  session = applyHintTier2(puzzle, session);
  assert.equal(session.hints.tier2Used, true);
  assert.equal(session.hints.tier2LinkIndex, 0);
  assert.equal(formatLinkSpan(0), 'Start → Slot 1');
  assert.equal(formatLinkSpan(1), 'Slot 1 → Slot 2');
  assert.equal(formatLinkSpan(4), 'Slot 4 → Finish');
  assert.equal(countHintsUsed(session.hints), 2);

  // Tier 3 locks correct tile into earliest unlocked slot (slot 0 -> 'flower')
  session = applyHintTier3(puzzle, session);
  assert.equal(session.hints.tier3Used, true);
  assert.equal(session.hints.tier3LockedSlotIndex, 0);
  assert.equal(session.slots[0], 'flower');
  assert.equal(session.lockedSlots[0], true);
  assert.equal(countHintsUsed(session.hints), 3);

  // Undo last unlocked tile does not touch locked slot 0
  session = removeLastUnlockedTile(session);
  assert.equal(session.slots[0], 'flower');
});

test('spoiler-free share grid never leaks solution words or anchors', () => {
  const puzzle = PUZZLES[0];
  let session = createInitialSession(puzzle, true);
  session = placeTileInSlot(session, 'flower', 0);
  session = placeTileInSlot(session, 'light', 1);
  session = placeTileInSlot(session, 'hole', 2);
  session = placeTileInSlot(session, 'punch', 3);
  session = evaluateChainAttempt(puzzle, session);

  session = applyHintTier1(puzzle, session);
  session = placeTileInSlot(session, 'pot', 1);
  session = evaluateChainAttempt(puzzle, session);

  const shareText = generateSpoilerFreeGrid(puzzle, session, 4);
  assert.ok(shareText.includes('Lexichain #142 · 2/5'));
  assert.ok(shareText.includes('🟩🟥🟩🟩'));
  assert.ok(shareText.includes('🟩🟩🟩🟩'));
  assert.ok(shareText.includes('Hints ●○○ (1/3) · Streak 4'));

  // Zero spoilers allowed
  const upper = shareText.toUpperCase();
  assert.equal(upper.includes(puzzle.startAnchor), false);
  assert.equal(upper.includes(puzzle.endAnchor), false);
  for (const tile of puzzle.tiles) {
    assert.equal(upper.includes(tile.word), false, `Share text leaked word ${tile.word}`);
  }
});

test('streak statistics increment on consecutive daily wins, reset on loss, and do not double-count', () => {
  let stats = createInitialStats();
  stats = recordCompletedPuzzle(stats, 'lex-140', true, '2026-12-27', true, 2, 0);
  assert.equal(stats.gamesPlayed, 1);
  assert.equal(stats.gamesWon, 1);
  assert.equal(stats.currentStreak, 1);
  assert.equal(stats.maxStreak, 1);
  assert.equal(stats.hintFreeWins, 1);
  assert.equal(stats.attemptDistribution[1], 1);

  // Duplicate record ignored
  const dup = recordCompletedPuzzle(stats, 'lex-140', true, '2026-12-27', true, 1, 0);
  assert.equal(dup.gamesPlayed, 1);

  // Next consecutive day win extends streak
  stats = recordCompletedPuzzle(stats, 'lex-141', true, '2026-12-28', true, 3, 1);
  assert.equal(stats.currentStreak, 2);
  assert.equal(stats.maxStreak, 2);
  assert.equal(stats.totalHintsUsed, 1);

  // Loss resets currentStreak but keeps maxStreak
  stats = recordCompletedPuzzle(stats, 'lex-142', true, '2026-12-29', false, 5, 2);
  assert.equal(stats.currentStreak, 0);
  assert.equal(stats.maxStreak, 2);
  assert.equal(stats.gamesPlayed, 3);
  assert.equal(stats.gamesWon, 2);
});
