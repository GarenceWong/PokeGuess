const TOTAL_ROUNDS = 10;
const MAX_POKEMON_ID = 1025;
const API_BASE = 'https://pokeapi.co/api/v2/pokemon/';

// ── STATE ──
let g = {};

// Session results — persists until page refresh, cleared on reload
let sessionResults = [];

// ── ELEMENT REFS ──
const $ = id => document.getElementById(id);
const screens = {
  splash: $('splash-screen'),
  game: $('game-screen'),
  gameover: $('gameover-screen'),
};

// ── INIT ──
document.addEventListener('DOMContentLoaded', () => {
  $('start-btn').addEventListener('click', startGame);
  $('next-btn').addEventListener('click', nextRound);
  $('replay-btn').addEventListener('click', startGame);
  $('home-btn').addEventListener('click', goHome);
  $('quit-btn').addEventListener('click', openQuitModal);
  $('modal-cancel').addEventListener('click', closeQuitModal);
  $('modal-confirm').addEventListener('click', doQuit);
  $('quit-modal').addEventListener('click', e => {
    if (e.target === $('quit-modal')) closeQuitModal();
  });
  initParticles();
});

// ── SCREEN MANAGEMENT ──
function showScreen(name) {
  Object.values(screens).forEach(s => s.classList.remove('active'));
  screens[name].classList.add('active');
}

// ── QUIT MODAL ──
function openQuitModal() {
  $('quit-modal').classList.add('open');
}

function closeQuitModal() {
  $('quit-modal').classList.remove('open');
}

function doQuit() {
  closeQuitModal();
  goHome();
}

// ── HOME ──
function goHome() {
  renderSessionPanel();
  showScreen('splash');
}

// ── GAME FLOW ──
function startGame() {
  g = {
    round: 0,
    score: 0,
    correct: 0,
    streak: 0,
    bestStreak: 0,
    answered: false,
    current: null,
    usedIds: new Set(),
    history: [],
  };
  showScreen('game');
  buildPips();
  loadRound();
}

async function loadRound(attempt = 0) {
  if (attempt > 5) { showError(); return; }

  g.round++;
  g.answered = false;

  $('result-banner').className = 'result-banner';
  $('result-banner').textContent = '';
  $('name-reveal').style.display = 'none';
  $('name-reveal').textContent = '';
  $('next-btn').style.display = 'none';
  $('choices').innerHTML = '';
  $('streak-toast').className = 'streak-toast';
  showLoading(true);
  updatePips();
  $('round-label').textContent = 'ROUND ' + g.round;

  const mainId = randId(g.usedIds);
  g.usedIds.add(mainId);

  const wrongPool = new Set([...g.usedIds]);
  const wrongIds = [];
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

    g.current = main;

    const spriteUrl =
      main.sprites?.other?.['official-artwork']?.front_default ||
      main.sprites?.front_default;

    if (!spriteUrl) throw new Error('No sprite available');

    await loadImage(spriteUrl);

    const img = $('pokemon-img');
    img.src = spriteUrl;
    img.className = 'pokemon-img';
    $('sil-glow').classList.remove('active');
    showLoading(false);

    $('type-hints').innerHTML = main.types
      .map(t => `<span class="hint-pill type-${t.type.name}">${t.type.name}</span>`)
      .join('');

    $('letter-hint').textContent = '';

    const allChoices = shuffle([main, w1, w2, w3]);
    const choicesEl = $('choices');
    allChoices.forEach(p => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = formatName(p.name);
      btn.dataset.name = p.name;
      btn.addEventListener('click', () => handleAnswer(p.name, btn));
      choicesEl.appendChild(btn);
    });

  } catch (err) {
    console.warn('Load failed, retrying...', err.message);
    g.round--;
    g.usedIds.delete(mainId);
    setTimeout(() => loadRound(attempt + 1), 700);
  }
}

function nextRound() {
  if (g.round >= TOTAL_ROUNDS) showGameOver();
  else loadRound();
}

// ── ANSWER HANDLING ──
function handleAnswer(chosen, clickedBtn) {
  if (g.answered) return;
  g.answered = true;

  const correctName = g.current.name;
  const isCorrect = chosen === correctName;

  document.querySelectorAll('.choice-btn').forEach(btn => {
    btn.disabled = true;
    if (btn.dataset.name === correctName)
      btn.classList.add(isCorrect ? 'correct' : 'reveal-correct');
  });
  if (!isCorrect) clickedBtn.classList.add('wrong');

  $('pokemon-img').classList.add('revealed');
  $('sil-glow').classList.add('active');

  const nr = $('name-reveal');
  nr.textContent = `It's ${formatName(correctName)}!`;
  nr.style.display = 'block';

  const banner = $('result-banner');
  if (isCorrect) {
    flashScreen();
    g.correct++;
    g.streak++;
    g.bestStreak = Math.max(g.streak, g.bestStreak);
    const bonus = g.streak > 1 ? (g.streak - 1) * 25 : 0;
    const pts = 100 + bonus;
    g.score += pts;
    banner.className = 'result-banner correct-banner';
    banner.textContent = `CORRECT! +${pts}`;
    if (g.streak >= 2) {
      const toast = $('streak-toast');
      toast.textContent = `◉ ${g.streak}× STREAK — BONUS +${bonus} PTS`;
      toast.className = 'streak-toast show';
    }
    popScore();
  } else {
    g.streak = 0;
    banner.className = 'result-banner wrong-banner';
    banner.textContent = 'WRONG!';
  }

  updatePips(isCorrect ? 'done' : 'wrong');

  g.history.push({
    name: g.current.name,
    sprite: g.current.sprites?.front_default,
    wasCorrect: isCorrect,
  });

  $('score-num').textContent = g.score;

  const nb = $('next-btn');
  nb.style.display = 'block';
  nb.textContent = g.round >= TOTAL_ROUNDS ? 'SEE RESULTS ▶' : 'NEXT ▶';
}

// ── GAME OVER ──
function showGameOver() {
  // Push to session log
  sessionResults.push({
    score: g.score,
    correct: g.correct,
    bestStreak: g.bestStreak,
    accuracy: Math.round((g.correct / TOTAL_ROUNDS) * 100),
  });

  showScreen('gameover');

  $('go-score').textContent = g.score.toLocaleString();
  $('go-correct').textContent = `${g.correct}/10`;
  $('go-streak').textContent = g.bestStreak;
  $('go-accuracy').textContent = Math.round((g.correct / TOTAL_ROUNDS) * 100) + '%';

  const pct = g.correct / TOTAL_ROUNDS;
  let grade =
    pct === 1        ? '★ POKÉMON MASTER ★'  :
    pct >= 0.9       ? 'ELITE FOUR WORTHY'    :
    pct >= 0.7       ? 'POKÉMON TRAINER'      :
    pct >= 0.5       ? 'RISING TRAINER'       :
    pct >= 0.3       ? 'STILL LEARNING'       :
                       'BACK TO PALLET TOWN';

  $('go-grade').textContent = grade;

  // Is this a new high score this session?
  const bestScore = Math.max(...sessionResults.map(r => r.score));
  const isNewBest = sessionResults.length > 1 && g.score === bestScore;
  const newBestEl = $('go-new-best');
  if (newBestEl) newBestEl.style.display = isNewBest ? 'block' : 'none';

  // Thumbnail row
  const row = $('go-pokemon-row');
  row.innerHTML = '';
  g.history.forEach(h => {
    if (!h.sprite) return;
    const img = document.createElement('img');
    img.className = 'go-pkmn-thumb' + (h.wasCorrect ? ' correct-thumb' : '');
    img.src = h.sprite;
    img.alt = h.name;
    img.title = formatName(h.name) + (h.wasCorrect ? ' ✓' : ' ✗');
    row.appendChild(img);
  });
}

// ── SESSION PANEL ──
function renderSessionPanel() {
  if (sessionResults.length === 0) {
    $('session-panel').style.display = 'none';
    return;
  }

  $('session-panel').style.display = 'block';

  const best = sessionResults.reduce((a, b) => a.score >= b.score ? a : b);
  $('session-best-badge').textContent = `BEST ${best.score.toLocaleString()} PTS`;

  const list = $('session-list');
  list.innerHTML = '';

  // Most recent first
  [...sessionResults].reverse().forEach((r, i) => {
    const gameNum = sessionResults.length - i;
    const isBest = r === best;

    const row = document.createElement('div');
    row.className = 'session-row' + (isBest ? ' is-best' : '');
    row.innerHTML = `
      <div class="session-num">#${gameNum}</div>
      <div class="session-score">${r.score.toLocaleString()} <span>pts</span></div>
      <div class="session-meta">
        <div class="session-correct">${r.correct}/10 correct</div>
        <div class="session-streak">🔥 ${r.bestStreak} streak</div>
      </div>
    `;
    list.appendChild(row);
  });
}

// ── ROUND PIPS ──
function buildPips() {
  const pips = $('round-pips');
  pips.innerHTML = '';
  for (let i = 0; i < TOTAL_ROUNDS; i++) {
    const pip = document.createElement('div');
    pip.className = 'pip' + (i === 0 ? ' current' : '');
    pip.id = `pip-${i}`;
    pips.appendChild(pip);
  }
}

function updatePips(result) {
  const idx = g.round - 1;
  if (result) {
    const pip = $(`pip-${idx}`);
    if (pip) pip.className = 'pip ' + result;
    const next = $(`pip-${idx + 1}`);
    if (next) next.className = 'pip current';
  }
}

// ── UI HELPERS ──
function showLoading(yes) {
  $('loading-wrap').style.display = yes ? 'flex' : 'none';
  $('pokemon-display').style.display = yes ? 'none' : 'flex';
  $('error-wrap').style.display = 'none';
}

function showError() {
  $('loading-wrap').style.display = 'none';
  $('pokemon-display').style.display = 'none';
  $('error-wrap').style.display = 'block';
}

function flashScreen() {
  const f = $('flash');
  f.classList.add('go');
  setTimeout(() => f.classList.remove('go'), 160);
}

function popScore() {
  const sv = $('score-num');
  sv.classList.add('pop');
  setTimeout(() => sv.classList.remove('pop'), 200);
}

// ── UTILITIES ──
function randId(exclude) {
  let id, safety = 0;
  do { id = Math.floor(Math.random() * MAX_POKEMON_ID) + 1; safety++; }
  while (exclude.has(id) && safety < 500);
  return id;
}

async function apiFetch(id) {
  const res = await fetch(API_BASE + id);
  if (!res.ok) throw new Error(`API ${res.status} for id ${id}`);
  return res.json();
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = resolve;
    img.onerror = reject;
    img.src = url;
  });
}

function shuffle(arr) { return [...arr].sort(() => Math.random() - 0.5); }

function formatName(name) {
  return name.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
}

// ── PARTICLE BACKGROUND ──
function initParticles() {
  const canvas = $('particles');
  const ctx = canvas.getContext('2d');
  let particles = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  const colors = [
    'rgba(167,139,250,',
    'rgba(129,140,248,',
    'rgba(196,181,253,',
    'rgba(255,255,255,',
  ];

  for (let i = 0; i < 80; i++) {
    particles.push({
      x: Math.random() * window.innerWidth,
      y: Math.random() * window.innerHeight,
      r: Math.random() * 1.2 + 0.2,
      vx: (Math.random() - 0.5) * 0.15,
      vy: (Math.random() - 0.5) * 0.15,
      a: Math.random() * 0.6 + 0.1,
      color: colors[Math.floor(Math.random() * colors.length)],
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `${p.color}${p.a})`;
      ctx.fill();
      p.x += p.vx;
      p.y += p.vy;
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;
    });
    requestAnimationFrame(draw);
  }
  draw();
}
