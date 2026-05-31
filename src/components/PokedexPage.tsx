import { useState, useEffect, useCallback, useMemo } from 'react';
import { formatName } from '../utils';

// ── Types ────────────────────────────────────────────────────────────────────

interface ListItem { name: string; url: string; }

interface PokeDetail {
  id: number;
  name: string;
  types: { type: { name: string } }[];
  height: number;
  weight: number;
  sprites: {
    front_default: string | null;
    other?: { 'official-artwork'?: { front_default: string | null } };
  };
  stats: { base_stat: number; stat: { name: string } }[];
  abilities: { ability: { name: string }; is_hidden: boolean }[];
}

interface ChainLink {
  species: { name: string; url: string };
  evolves_to: ChainLink[];
}

interface EvoMember { name: string; id: number; }
interface EvoStage  { members: EvoMember[]; }

interface FullDetail {
  pokemon:     PokeDetail;
  flavorText:  string;
  evoStages:   EvoStage[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

const GENS = [
  { label: 'ALL',  min: 1,   max: 1025 },
  { label: 'I',    min: 1,   max: 151  },
  { label: 'II',   min: 152, max: 251  },
  { label: 'III',  min: 252, max: 386  },
  { label: 'IV',   min: 387, max: 493  },
  { label: 'V',    min: 494, max: 649  },
  { label: 'VI',   min: 650, max: 721  },
  { label: 'VII',  min: 722, max: 809  },
  { label: 'VIII', min: 810, max: 905  },
  { label: 'IX',   min: 906, max: 1025 },
];

const ALL_TYPES = [
  'normal','fire','water','electric','grass','ice',
  'fighting','poison','ground','flying','psychic','bug',
  'rock','ghost','dragon','dark','steel','fairy',
];

const STAT_COLORS: Record<string, string> = {
  hp:               '#ff5f7e',
  attack:           '#f0a500',
  defense:          '#00d4ff',
  'special-attack': '#c070c0',
  'special-defense':'#5b8af8',
  speed:            '#00e5b0',
};
const STAT_SHORT: Record<string, string> = {
  hp: 'HP', attack: 'ATK', defense: 'DEF',
  'special-attack': 'SP.A', 'special-defense': 'SP.D', speed: 'SPE',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

const getId      = (url: string) => parseInt(url.split('/').slice(-2, -1)[0]);
const art        = (id: number)  =>
  `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${id}.png`;
const typeIcon   = (t: string)   =>
  `https://raw.githubusercontent.com/duiker101/pokemon-type-svg-icons/master/icons/${t}.svg`;

function parseChain(link: ChainLink): EvoStage[] {
  const stages: EvoStage[] = [
    { members: [{ name: link.species.name, id: getId(link.species.url) }] },
  ];
  if (link.evolves_to.length === 0) return stages;

  const s1: EvoMember[]  = [];
  const s2Links: ChainLink[] = [];
  for (const evo of link.evolves_to) {
    s1.push({ name: evo.species.name, id: getId(evo.species.url) });
    s2Links.push(...evo.evolves_to);
  }
  stages.push({ members: s1 });
  if (s2Links.length > 0)
    stages.push({ members: s2Links.map(l => ({ name: l.species.name, id: getId(l.species.url) })) });

  return stages;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function PokedexPage() {
  const [allPokemon,    setAllPokemon]    = useState<ListItem[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState('');
  const [genIdx,        setGenIdx]        = useState(0);
  const [activeType,    setActiveType]    = useState('');
  const [typeIds,       setTypeIds]       = useState<Set<number> | null>(null);
  const [typeLoading,   setTypeLoading]   = useState(false);
  const [displayCount,  setDisplayCount]  = useState(60);
  const [detail,        setDetail]        = useState<FullDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // Pokémon of the Day — changes each UTC day
  const potdId = useMemo(() => (Math.floor(Date.now() / 86_400_000) % 1025) + 1, []);

  // ── Data fetching ──────────────────────────────────────────────────────────

  useEffect(() => {
    fetch('https://pokeapi.co/api/v2/pokemon?limit=1025')
      .then(r => r.json())
      .then(d => { setAllPokemon(d.results); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  useEffect(() => { setDisplayCount(60); }, [search, genIdx, activeType]);

  const handleTypeFilter = useCallback(async (type: string) => {
    if (type === activeType) { setActiveType(''); setTypeIds(null); return; }
    setActiveType(type);
    setTypeLoading(true);
    try {
      const data = await fetch(`https://pokeapi.co/api/v2/type/${type}`).then(r => r.json());
      setTypeIds(new Set<number>(data.pokemon.map((p: any) => getId(p.pokemon.url))));
    } catch {}
    setTypeLoading(false);
  }, [activeType]);

  const openDetailById = useCallback(async (id: number) => {
    setDetailLoading(true);
    setDetail(null);
    try {
      const [pokemon, species] = await Promise.all([
        fetch(`https://pokeapi.co/api/v2/pokemon/${id}`).then(r => r.json()),
        fetch(`https://pokeapi.co/api/v2/pokemon-species/${id}`).then(r => r.json()),
      ]);
      const evoData = await fetch(species.evolution_chain.url).then(r => r.json());
      const flavorText = (species.flavor_text_entries as any[])
        .find(e => e.language.name === 'en')
        ?.flavor_text.replace(/[\f\n\r]/g, ' ').replace(/\s+/g, ' ').trim() ?? '';
      setDetail({ pokemon, flavorText, evoStages: parseChain(evoData.chain) });
    } catch {}
    setDetailLoading(false);
  }, []);

  const closeDetail = () => { setDetail(null); setDetailLoading(false); };

  // ── Filtering ──────────────────────────────────────────────────────────────

  const filtered = allPokemon.filter(p => {
    const id = getId(p.url);
    const g  = GENS[genIdx];
    if (id < g.min || id > g.max) return false;
    if (search && !p.name.includes(search.toLowerCase().trim())) return false;
    if (typeIds !== null && !typeIds.has(id)) return false;
    return true;
  });

  const shown      = filtered.slice(0, displayCount);
  const potdName   = allPokemon.find(p => getId(p.url) === potdId)?.name ?? '';
  const showPotd   = !search && genIdx === 0 && !activeType && allPokemon.length > 0;

  // Detail computed values (avoids IIFE in JSX)
  const dp        = detail?.pokemon ?? null;
  const dpSprite  = dp?.sprites.other?.['official-artwork']?.front_default
                 || dp?.sprites.front_default || '';

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="pokedex-page">

      {/* ── Header ── */}
      <div className="pokedex-header">
        <h2 className="pokedex-title">POKÉDEX</h2>
        <span className="pokedex-count">
          {loading ? '…' : `${filtered.length.toLocaleString()} Pokémon`}
        </span>
      </div>

      {/* ── Search ── */}
      <input
        className="pokedex-search"
        type="text"
        placeholder="Search by name…"
        value={search}
        onChange={e => setSearch(e.target.value)}
      />

      {/* ── Generation filter ── */}
      <div className="filter-section">
        <div className="filter-label">GENERATION</div>
        <div className="gen-filters">
          {GENS.map((g, i) => (
            <button
              key={g.label}
              className={`gen-btn${genIdx === i ? ' active' : ''}`}
              onClick={() => setGenIdx(i)}
            >
              {g.label}
            </button>
          ))}
        </div>
      </div>

      {/* ── Type filter ── */}
      <div className="filter-section">
        <div className="filter-label">
          TYPE {typeLoading && <span className="type-loading-dot">•••</span>}
        </div>
        <div className="type-filter-row">
          {ALL_TYPES.map(t => (
            <button
              key={t}
              className={`type-filter-btn type-${t}${activeType === t ? ' active' : ''}`}
              onClick={() => handleTypeFilter(t)}
            >
              <img className="type-icon" src={typeIcon(t)} alt="" />
              {t}
            </button>
          ))}
        </div>
      </div>

      {/* ── Pokémon of the Day ── */}
      {showPotd && (
        <div className="potd-section">
          <div className="potd-eyebrow">✦ POKÉMON OF THE DAY</div>
          <button className="potd-card" onClick={() => openDetailById(potdId)}>
            <img className="potd-sprite" src={art(potdId)} alt={formatName(potdName)} />
            <div className="potd-info">
              <span className="potd-num">#{String(potdId).padStart(3, '0')}</span>
              <span className="potd-name">{formatName(potdName)}</span>
              <span className="potd-cta">View details →</span>
            </div>
          </button>
        </div>
      )}

      {/* ── Grid ── */}
      {loading || typeLoading ? (
        <div className="pokedex-loading">
          <div className="pokeball-loader">
            <div className="pb-top" /><div className="pb-mid" />
            <div className="pb-bot" /><div className="pb-center" />
          </div>
          <div className="loading-text">{typeLoading ? 'FILTERING…' : 'LOADING POKÉDEX…'}</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="pokedex-empty">No Pokémon found.</div>
      ) : (
        <>
          <div className="poke-grid">
            {shown.map(p => {
              const id = getId(p.url);
              return (
                <button key={p.name} className="poke-card" onClick={() => openDetailById(id)}>
                  <span className="poke-num">#{String(id).padStart(3, '0')}</span>
                  <img className="poke-sprite" src={art(id)} alt={formatName(p.name)} loading="lazy" />
                  <span className="poke-name">{formatName(p.name)}</span>
                </button>
              );
            })}
          </div>

          {displayCount < filtered.length && (
            <button className="load-more-btn" onClick={() => setDisplayCount(c => c + 60)}>
              LOAD MORE
              <span className="load-more-count">{filtered.length - displayCount} remaining</span>
            </button>
          )}
        </>
      )}

      {/* ── Detail Modal ── */}
      {(dp || detailLoading) && (
        <div className="detail-overlay" onClick={closeDetail}>
          <div className="detail-card" onClick={e => e.stopPropagation()}>
            <div className="detail-top-bar" />
            <button className="detail-close" onClick={closeDetail}>✕</button>

            {detailLoading && (
              <div className="pokedex-loading" style={{ padding: '3rem 0' }}>
                <div className="pokeball-loader">
                  <div className="pb-top" /><div className="pb-mid" />
                  <div className="pb-bot" /><div className="pb-center" />
                </div>
              </div>
            )}

            {dp && detail && (
              <>
                {/* Hero row: sprite + basic info */}
                <div className="detail-hero">
                  <img className="detail-sprite" src={dpSprite} alt={formatName(dp.name)} />
                  <div className="detail-info">
                    <div className="detail-id">#{String(dp.id).padStart(3, '0')}</div>
                    <div className="detail-name">{formatName(dp.name)}</div>
                    <div className="detail-types">
                      {dp.types.map(t => (
                        <span key={t.type.name} className={`hint-pill type-${t.type.name}`}>
                          <img className="type-icon" src={typeIcon(t.type.name)} alt="" />
                          {t.type.name}
                        </span>
                      ))}
                    </div>
                    <div className="detail-measurements">
                      <div className="detail-measure">
                        <span className="measure-val">{(dp.height / 10).toFixed(1)}m</span>
                        <span className="measure-lbl">Height</span>
                      </div>
                      <div className="detail-sep" />
                      <div className="detail-measure">
                        <span className="measure-val">{(dp.weight / 10).toFixed(1)}kg</span>
                        <span className="measure-lbl">Weight</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Evolution chain */}
                {detail.evoStages.length > 1 && (
                  <>
                    <div className="detail-section-label">EVOLUTION</div>
                    <div className="evo-chain">
                      {detail.evoStages.map((stage, si) => (
                        <div key={si} className="evo-stage-group">
                          {si > 0 && <div className="evo-arrow">→</div>}
                          <div className="evo-stage">
                            {stage.members.map(m => (
                              <button
                                key={m.name}
                                className={`evo-card${m.id === dp.id ? ' evo-active' : ''}`}
                                onClick={() => openDetailById(m.id)}
                              >
                                <img src={art(m.id)} alt={formatName(m.name)} />
                                <span>{formatName(m.name)}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}

                {/* Base stats */}
                <div className="detail-section-label">BASE STATS</div>
                <div className="detail-stats">
                  {dp.stats.map(s => (
                    <div key={s.stat.name} className="stat-row">
                      <span className="stat-lbl">{STAT_SHORT[s.stat.name] || s.stat.name}</span>
                      <span className="stat-num">{s.base_stat}</span>
                      <div className="stat-bar-bg">
                        <div
                          className="stat-bar-fill"
                          style={{
                            width: `${Math.min(100, (s.base_stat / 255) * 100)}%`,
                            background: STAT_COLORS[s.stat.name] || 'var(--cyan)',
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                {/* Abilities */}
                <div className="detail-section-label">ABILITIES</div>
                <div className="detail-abilities">
                  {dp.abilities.map(a => (
                    <span
                      key={a.ability.name}
                      className={`ability-badge${a.is_hidden ? ' hidden-ability' : ''}`}
                    >
                      {formatName(a.ability.name)}
                      {a.is_hidden && <span className="hidden-tag">Hidden</span>}
                    </span>
                  ))}
                </div>

                {/* Pokédex entry */}
                {detail.flavorText && (
                  <>
                    <div className="detail-section-label">POKÉDEX ENTRY</div>
                    <p className="detail-flavor">"{detail.flavorText}"</p>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
