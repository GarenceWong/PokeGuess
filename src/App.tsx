import { useState } from 'react';
import { useGame } from './useGame';
import Particles from './components/Particles';
import LottieFavicon from './components/LottieFavicon';
import SplashScreen from './components/SplashScreen';
import GameScreen from './components/GameScreen';
import GameOver from './components/GameOver';
import Navbar from './components/Navbar';
import PokedexPage from './components/PokedexPage';

export default function App() {
  const [page, setPage] = useState<'home' | 'pokedex'>('home');
  const { screen, game, sessionResults, startGame, handleAnswer, nextRound, goHome, getGameOverData } = useGame();

  const handlePageChange = (p: 'home' | 'pokedex') => {
    if (p === 'home' && screen !== 'splash') goHome();
    setPage(p);
  };

  const background = (
    <>
      <LottieFavicon />
      <div className={`flash${game.flashActive ? ' go' : ''}`} />
      <Particles />
    </>
  );

  // During active game, hide navbar — topbar in GameScreen acts as header
  if (screen === 'game') {
    return (
      <>
        {background}
        <GameScreen
          game={game}
          onAnswer={handleAnswer}
          onNext={nextRound}
          onQuit={() => { goHome(); setPage('home'); }}
        />
      </>
    );
  }

  return (
    <>
      {background}
      <Navbar page={page} onPage={handlePageChange} />

      {page === 'pokedex' ? (
        <div className="screen active">
          <PokedexPage />
        </div>
      ) : screen === 'splash' ? (
        <SplashScreen onStart={startGame} sessionResults={sessionResults} />
      ) : screen === 'gameover' ? (
        <GameOver
          data={getGameOverData()}
          onPlayAgain={startGame}
          onHome={() => { goHome(); setPage('home'); }}
        />
      ) : null}
    </>
  );
}
