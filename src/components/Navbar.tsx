interface NavbarProps {
  page: 'home' | 'pokedex';
  onPage: (p: 'home' | 'pokedex') => void;
}

export default function Navbar({ page, onPage }: NavbarProps) {
  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <div className="nav-logo">PokéGuesser</div>
        <div className="nav-links">
          <button
            className={`nav-link${page === 'home' ? ' active' : ''}`}
            onClick={() => onPage('home')}
          >
            GAME
          </button>
          <button
            className={`nav-link${page === 'pokedex' ? ' active' : ''}`}
            onClick={() => onPage('pokedex')}
          >
            POKÉDEX
          </button>
        </div>
      </div>
    </nav>
  );
}
