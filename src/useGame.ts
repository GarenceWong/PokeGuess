import { useState, useCallback, useRef } from 'react';
import type { GameState, SessionResult, Screen } from './types';
import { TOTAL_ROUNDS, randId, apiFetch, loadImage, shuffle, formatName, getGrade } from './utils';
import { sounds } from './sounds';

const initialGameState = (): GameState => ({
  round: 0,
  score: 0,
  correct: 0,
  streak: 0,
  bestStreak: 0,
  answered: false,
  current: null,
  choices: [],
  usedIds: new Set(),
  history: [],
  loading: true,
  error: false,
  flashActive: false,
  scorePop: false,
  streakToast: '',
  resultBanner: { text: '', type: null },
  nameReveal: '',
  showNext: false,
  answeredWith: '',
});

export function useGame() {
  const [screen, setScreen] = useState<Screen>('splash');
  const [game, setGame] = useState<GameState>(initialGameState());
  const [sessionResults, setSessionResults] = useState<SessionResult[]>([]);
  const gameRef = useRef<GameState>(initialGameState());

  const updateGame = useCallback((updater: Partial<GameState> | ((prev: GameState) => GameState)) => {
    setGame(prev => {
      const next = typeof updater === 'function' ? updater(prev) : { ...prev, ...updater };
      gameRef.current = next;
      return next;
    });
  }, []);

  const loadRound = useCallback(async (attempt = 0) => {
    if (attempt > 5) {
      updateGame({ error: true, loading: false });
      return;
    }

    updateGame(prev => ({
      ...prev,
      round: prev.round + 1,
      answered: false,
      loading: true,
      error: false,
      resultBanner: { text: '', type: null },
      nameReveal: '',
      showNext: false,
      streakToast: '',
      answeredWith: '',
      choices: [],
    }));

    const g = gameRef.current;
    const mainId = randId(g.usedIds);
    const newUsedIds = new Set(g.usedIds);
    newUsedIds.add(mainId);

    const wrongPool = new Set(newUsedIds);
    const wrongIds: number[] = [];
    while (wrongIds.length < 3) {
      const wid = randId(wrongPool);
      wrongPool.add(wid);
      wrongIds.push(wid);
    }

    try {
      const [main, w1, w2, w3] = await Promise.all([
        apiFetch(mainId),
        apiFetch(wrongIds[0]),
        apiFetch(wrongIds[1]),
        apiFetch(wrongIds[2]),
      ]);

      const spriteUrl =
        main.sprites?.other?.['official-artwork']?.front_default ||
        main.sprites?.front_default;

      if (!spriteUrl) throw new Error('No sprite available');

      await loadImage(spriteUrl);

      updateGame(prev => ({
        ...prev,
        current: main,
        choices: shuffle([main, w1, w2, w3]),
        usedIds: newUsedIds,
        loading: false,
      }));
    } catch (err) {
      console.warn('Load failed, retrying...', err);
      updateGame(prev => ({
        ...prev,
        round: prev.round - 1,
        usedIds: new Set([...prev.usedIds].filter(id => id !== mainId)),
      }));
      setTimeout(() => loadRound(attempt + 1), 700);
    }
  }, [updateGame]);

  const startGame = useCallback(() => {
    const fresh = initialGameState();
    gameRef.current = fresh;
    setGame(fresh);
    setScreen('game');
    setTimeout(() => loadRound(0), 0);
  }, [loadRound]);

  const handleAnswer = useCallback((chosenName: string) => {
    const g = gameRef.current;
    if (g.answered || !g.current) return;

    const correctName = g.current.name;
    const isCorrect = chosenName === correctName;

    let newScore = g.score;
    let newStreak = g.streak;
    let newBestStreak = g.bestStreak;
    let newCorrect = g.correct;
    let streakToast = '';
    let bannerText = '';

    if (isCorrect) {
      newStreak = g.streak + 1;
      newBestStreak = Math.max(newStreak, g.bestStreak);
      newCorrect = g.correct + 1;
      const bonus = newStreak > 1 ? (newStreak - 1) * 25 : 0;
      const pts = 100 + bonus;
      newScore = g.score + pts;
      bannerText = `CORRECT! +${pts}`;
      if (newStreak >= 2) {
        streakToast = `◉ ${newStreak}× STREAK — BONUS +${bonus} PTS`;
        setTimeout(() => sounds.streak(), 210);
      }
      sounds.correct();
    } else {
      newStreak = 0;
      bannerText = 'WRONG!';
      sounds.wrong();
    }

    const sprite = g.current.sprites?.front_default ?? null;

    updateGame(prev => ({
      ...prev,
      answered: true,
      score: newScore,
      streak: newStreak,
      bestStreak: newBestStreak,
      correct: newCorrect,
      flashActive: isCorrect,
      scorePop: isCorrect,
      streakToast,
      answeredWith: chosenName,
      resultBanner: { text: bannerText, type: isCorrect ? 'correct' : 'wrong' },
      nameReveal: `It's ${formatName(correctName)}!`,
      showNext: true,
      history: [
        ...prev.history,
        { name: correctName, sprite, wasCorrect: isCorrect },
      ],
    }));

    if (isCorrect) {
      setTimeout(() => updateGame({ flashActive: false }), 160);
      setTimeout(() => updateGame({ scorePop: false }), 200);
    }
  }, [updateGame]);

  const nextRound = useCallback(() => {
    const g = gameRef.current;
    if (g.round >= TOTAL_ROUNDS) {
      sounds.gameOver(g.correct >= 6);
      setSessionResults(prev => [
        ...prev,
        {
          score: g.score,
          correct: g.correct,
          bestStreak: g.bestStreak,
          accuracy: Math.round((g.correct / TOTAL_ROUNDS) * 100),
        },
      ]);
      setScreen('gameover');
    } else {
      sounds.next();
      loadRound();
    }
  }, [loadRound]);

  const goHome = useCallback(() => {
    setScreen('splash');
  }, []);

  const getGameOverData = useCallback(() => {
    const g = gameRef.current;
    return {
      score: g.score,
      correct: g.correct,
      bestStreak: g.bestStreak,
      accuracy: Math.round((g.correct / TOTAL_ROUNDS) * 100),
      grade: getGrade(g.correct),
      history: g.history,
    };
  }, []);

  return {
    screen,
    game,
    sessionResults,
    startGame,
    handleAnswer,
    nextRound,
    goHome,
    getGameOverData,
    TOTAL_ROUNDS,
  };
}
