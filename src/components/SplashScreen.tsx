import type { SessionResult } from '../types';

interface Props {
  onStart: () => void;
  sessionResults: SessionResult[];
}

export default function SplashScreen({ onStart, sessionResults }: Props) {
  const best = sessionResults.length > 0
    ? sessionResults.reduce((a, b) => a.score >= b.score ? a : b)
    : null;

  return (
    <div className="screen active">
      <div className="splash">
        <h1 className="splash-title">
          <span className="who">Who's</span>
          <span className="that">That</span>
          <span className="pokemon">Pokémon?</span>
        </h1>
        <p className="splash-sub">All generations · Silhouette guessing · Streak bonuses</p>

        <div className="splash-rules">
          <div className="rule-item">
            <div className="rule-icon">◉</div>
            <div className="rule-text">Pokémon silhouette is hidden — identify who it is</div>
          </div>
          <div className="rule-item">
            <div className="rule-icon">◈</div>
            <div className="rule-text">Type shown as a hint</div>
          </div>
          <div className="rule-item">
            <div className="rule-icon">◆</div>
            <div className="rule-text">4 choices · 10 rounds · streak bonus points</div>
          </div>
        </div>

        <button className="start-btn" onClick={onStart}>START GAME</button>

        {sessionResults.length > 0 && (
          <div className="session-panel">
            <div className="session-header">
              <div className="session-title">SESSION RESULTS</div>
              {best && (
                <div className="session-badge">BEST {best.score.toLocaleString()} PTS</div>
              )}
            </div>
            <div className="session-list">
              {[...sessionResults].reverse().map((r, i) => {
                const gameNum = sessionResults.length - i;
                const isBest = r === best;
                return (
                  <div key={gameNum} className={`session-row${isBest ? ' is-best' : ''}`}>
                    <div className="session-num">#{gameNum}</div>
                    <div className="session-score">{r.score.toLocaleString()} <span>pts</span></div>
                    <div className="session-meta">
                      <div className="session-correct">{r.correct}/10 correct</div>
                      <div className="session-streak">🔥 {r.bestStreak} streak</div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="session-note">⟳ Resets on page refresh · No login required</div>
          </div>
        )}

        <div className="splash-footer">PokéAPI · No login required · Free forever</div>
      </div>
    </div>
  );
}
