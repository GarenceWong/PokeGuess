# PokéGuesser

A browser-based Pokémon guessing game built with React, TypeScript, and Vite — powered by the free PokéAPI.

## Pages

### GAME — Who's That Pokémon?
- 10-round sessions across all generations (Gen I–IX, 1025 Pokémon)
- Silhouette reveal with 4 multiple-choice answers
- Type hint pills shown after answering
- Score system with streak bonuses
- Round tracker pips and per-round result banner
- Game over screen with thumbnail history recap and performance grade
- Synthesised sound effects via the Web Audio API (no external library)
- Previous session results shown on the home splash screen

### POKÉDEX
- Browse all 1025 Pokémon with lazy-loaded official artwork
- Search by name, filter by generation (I–IX) and type (18 types)
- Pokémon of the Day — rotates daily based on UTC date
- Detail modal with: sprite, types, height/weight, evolution chain, base stats, abilities, and Pokédex flavor text
- Paginated grid (60 at a time) with a Load More button

## Tech Stack

| Layer | Library / Tool |
|---|---|
| Framework | React 18 |
| Language | TypeScript 5 |
| Build | Vite 5 |
| Animations | @lottiefiles/dotlottie-react |
| Data | PokéAPI (no API key required) |

## Getting Started

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Project Structure

```
src/
  App.tsx              # Root — page routing + screen orchestration
  main.tsx             # React entry point
  useGame.ts           # All game state and round logic
  sounds.ts            # Web Audio API sound effects
  types.ts             # Shared TypeScript interfaces
  utils.ts             # API helpers, formatting, grading
  components/
    Navbar.tsx          # Floating pill nav (GAME / POKÉDEX)
    SplashScreen.tsx    # Home / start screen
    GameScreen.tsx      # Active round UI
    GameOver.tsx        # End-of-session results
    PokedexPage.tsx     # Full Pokédex browser
    Particles.tsx       # Animated background particles
    QuitModal.tsx       # Mid-game quit confirmation
    LottieFavicon.tsx   # Animated favicon
```
