const TOTAL_ROUNDS = 10;
const MAX_POKEMON_ID = 1025;
const API_BASE = 'https://pokeapi.co/api/v2/pokemon/';

export { TOTAL_ROUNDS, MAX_POKEMON_ID };

export function randId(exclude: Set<number>): number {
  let id: number;
  let safety = 0;
  do {
    id = Math.floor(Math.random() * MAX_POKEMON_ID) + 1;
    safety++;
  } while (exclude.has(id) && safety < 500);
  return id;
}

export async function apiFetch(id: number) {
  const res = await fetch(API_BASE + id);
  if (!res.ok) throw new Error(`API ${res.status} for id ${id}`);
  return res.json();
}

export function loadImage(url: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = reject;
    img.src = url;
  });
}

export function shuffle<T>(arr: T[]): T[] {
  return [...arr].sort(() => Math.random() - 0.5);
}

export function formatName(name: string): string {
  return name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

export function getGrade(correct: number): string {
  const pct = correct / TOTAL_ROUNDS;
  if (pct === 1)    return '★ POKÉMON MASTER ★';
  if (pct >= 0.9)   return 'ELITE FOUR WORTHY';
  if (pct >= 0.7)   return 'POKÉMON TRAINER';
  if (pct >= 0.5)   return 'RISING TRAINER';
  if (pct >= 0.3)   return 'STILL LEARNING';
  return 'BACK TO PALLET TOWN';
}
