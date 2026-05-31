import { useState } from 'react';
import type { GameState } from '../types';
import { formatName, TOTAL_ROUNDS } from '../utils';
import { sounds } from '../sounds';
import QuitModal from './QuitModal';

interface Props {
  game: GameState;
  onAnswer: (name: string) => void;
  onNext: () => void;
  onQuit: () => void;
}

export default function GameScreen({ game, onAnswer, onNext, onQuit }: Props) {
  const [quitOpen, setQuitOpen] = useState(false);

  const spriteUrl =
    game.current?.sprites?.other?.['official-artwork']?.front_default ||
    game.current?.sprites?.front_default ||
    '';

  const correctName = game.current?.name ?? '';

  return (
    <>
      <QuitModal
        open={quitOpen}
        onCancel={() => setQuitOpen(false)}
        onConfirm={() => { setQuitOpen(false); onQuit(); }}
      />

      <div className="screen active">
        <main className="game-main">
          {/* Topbar */}
          <div className="topbar">
            <div className="topbar-left">
              <div className="topbar-logo">PokéGuesser</div>
            </div>
            <div className="topbar-center">
              <div className="round-pips">
                {Array.from({ length: TOTAL_ROUNDS }, (_, i) => {
                  const idx = i;
                  const roundIdx = game.round - 1;
                  let cls = 'pip';
                  if (idx < roundIdx) {
                    const h = game.history[idx];
                    cls += h ? (h.wasCorrect ? ' done' : ' wrong') : ' done';
                  } else if (idx === roundIdx) {
                    cls += ' current';
                  }
                  return <div key={i} className={cls} />;
                })}
              </div>
            </div>
            <div className="topbar-right" style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="score-wrap">
                <div className="score-label">SCORE</div>
                <div className={`score-val${game.scorePop ? ' pop' : ''}`}>{game.score}</div>
              </div>
              <button className="quit-btn" onClick={() => setQuitOpen(true)}>QUIT</button>
            </div>
          </div>

          {/* Stage */}
          <div className="stage">
            <div className="stage-scanlines" />
            <div className="q-text">WHO'S THAT POKÉMON?!</div>

            {game.loading && (
              <div className="loading-wrap">
                <div className="pokeball-loader">
                  <div className="pb-top" />
                  <div className="pb-mid" />
                  <div className="pb-bot" />
                  <div className="pb-center" />
                </div>
                <div className="loading-text">LOADING...</div>
              </div>
            )}

            {game.error && (
              <div className="error-wrap">
                <div className="error-text">⚠ Connection issue — retrying...</div>
              </div>
            )}

            {!game.loading && !game.error && game.current && (
              <div className="pokemon-display" style={{ display: 'flex' }}>
                <div className="silhouette-wrap">
                  <img
                    className={`pokemon-img${game.answered ? ' revealed' : ''}`}
                    src={spriteUrl}
                    alt="Who's that Pokémon?"
                  />
                  <div className={`silhouette-glow${game.answered ? ' active' : ''}`} />
                </div>
                <div className="hint-row">
                  {game.current.types.map(t => (
                    <span key={t.type.name} className={`hint-pill type-${t.type.name}`}>
                      <img
                        className="type-icon"
                        src={`https://raw.githubusercontent.com/duiker101/pokemon-type-svg-icons/master/icons/${t.type.name}.svg`}
                        alt=""
                      />
                      {t.type.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Result banner */}
          {game.resultBanner.type && (
            <div className={`result-banner ${game.resultBanner.type === 'correct' ? 'correct-banner' : 'wrong-banner'}`}>
              {game.resultBanner.text}
            </div>
          )}

          {game.nameReveal && (
            <div className="name-reveal">{game.nameReveal}</div>
          )}

          {game.streakToast && (
            <div className="streak-toast show">{game.streakToast}</div>
          )}

          {/* Choices */}
          <div className="choices">
            {game.choices.map(p => {
              let cls = 'choice-btn';
              if (game.answered) {
                const wasWrongAnswer = game.answeredWith !== correctName;
                if (p.name === correctName) {
                  cls += wasWrongAnswer ? ' reveal-correct' : ' correct';
                } else if (p.name === game.answeredWith && wasWrongAnswer) {
                  cls += ' wrong';
                }
              }
              return (
                <button
                  key={p.name}
                  className={cls}
                  disabled={game.answered}
                  onClick={() => { sounds.select(); onAnswer(p.name); }}
                >
                  {formatName(p.name)}
                </button>
              );
            })}
          </div>

          {game.showNext && (
            <button className="next-btn" style={{ display: 'block' }} onClick={onNext}>
              {game.round >= TOTAL_ROUNDS ? 'SEE RESULTS ▶' : 'NEXT ▶'}
            </button>
          )}
        </main>
      </div>
    </>
  );
}
