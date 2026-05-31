import { formatName } from '../utils';
import type { HistoryEntry } from '../types';

interface GameOverData {
  score: number;
  correct: number;
  bestStreak: number;
  accuracy: number;
  grade: string;
  history: HistoryEntry[];
}

interface Props {
  data: GameOverData;
  onPlayAgain: () => void;
  onHome: () => void;
}

export default function GameOver({ data, onPlayAgain, onHome }: Props) {
  return (
    <div className="screen active">
      <div className="gameover-wrap">
        <div className="gameover-card">
          <div className="go-top-bar" />
          <div className="go-eyebrow">GAME OVER</div>
          <div className="go-grade">{data.grade}</div>
          <div className="go-score-wrap">
            <div className="go-score">{data.score.toLocaleString()}</div>
            <div className="go-score-label">POINTS</div>
          </div>

          <div className="go-divider" />

          <div className="go-stats">
            <div className="go-stat">
              <div className="go-stat-val">{data.correct}/10</div>
              <div className="go-stat-lbl">Correct</div>
            </div>
            <div className="go-stat-sep" />
            <div className="go-stat">
              <div className="go-stat-val">{data.bestStreak}</div>
              <div className="go-stat-lbl">Best Streak</div>
            </div>
            <div className="go-stat-sep" />
            <div className="go-stat">
              <div className="go-stat-val">{data.accuracy}%</div>
              <div className="go-stat-lbl">Accuracy</div>
            </div>
          </div>

          <div className="go-divider" />

          <div className="go-pokemon-row">
            {data.history.map((h, i) =>
              h.sprite ? (
                <img
                  key={i}
                  className={`go-pkmn-thumb${h.wasCorrect ? ' correct-thumb' : ''}`}
                  src={h.sprite}
                  alt={h.name}
                  title={`${formatName(h.name)}${h.wasCorrect ? ' ✓' : ' ✗'}`}
                />
              ) : null
            )}
          </div>

          <div className="go-btn-row">
            <button className="replay-btn" onClick={onPlayAgain}>PLAY AGAIN</button>
            <button className="home-btn" onClick={onHome}>HOME</button>
          </div>
          <div className="go-footer">Developed by Garence Wong</div>
        </div>
      </div>
    </div>
  );
}
