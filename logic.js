/* ==========================================================
   Wordle – game logic
   ========================================================== */
(() => {
  'use strict';

  const WORD_LEN = 5;
  const MAX_GUESSES = 6;
  const MAX_HINTS = 3;
  const FLIP_MS = 500;           // keep in sync with --flip in styles.css
  const WORDLIST_URL = 'https://raw.githubusercontent.com/Blkzer0/Wordlists/master/5-letters.txt';

  const LS_STATS = 'wordle.stats.v1';
  const LS_STATE = 'wordle.state.v1';
  const LS_SETTINGS = 'wordle.settings.v1';

  /* ---------- Built-in word list (works instantly, offline) ----------
     Used as the pool of secret words (common, fair words) and as a
     fallback dictionary. The big remote list is used to validate guesses. */
  const FALLBACK_WORDS = (
    'about above abuse actor adapt admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter among anger angle angry ankle apart apple apply arena argue arise armor array aside asset avoid awake award aware badly baker basic basis beach beard beast begin being below bench berry birth black blade blame blank blast blaze bleed blend bless blind block blood bloom board boast bonus boost booth bound brain brake brand brave bread break breed brick bride brief bring broad broke brown brush build built bunch burst buyer cabin cable candy canoe carry carve catch cause chain chair chalk charm chart chase cheap check cheek cheer chess chest chief child chill choir chord chunk cider civic claim class clean clear clerk click cliff climb cling clock close cloth cloud clown coach coast color comic coral couch cough could count court cover crack craft crane crash crawl crazy cream crime crisp cross crowd crown crumb crush curve cycle daily dairy dance dealt death debut decay delay delta dense depth diary dirty ditch dizzy dodge doubt dough dozen draft drain drama drank drawn dream dress dried drift drill drink drive drown eager eagle early earth eight elbow elder elect elite empty enemy enjoy enter entry equal error essay event every exact exist extra fable faint fairy faith false fancy fault feast fence fever fiber field fifth fifty fight final first flame flash fleet flesh float flock flood floor flour fluid flush focus force forge forth forty forum found frame frank fresh front frost fruit fully funny gauge ghost giant given glade glass gleam globe glory glove going grace grade grain grand grant grape graph grasp grass grave great green greet grief grill grind groan gross group grove grown guard guess guest guide guilt habit happy harsh haste haunt heart heavy hedge hello hence honey honor horse hotel house human humor hurry ideal image imply index inner input irony issue ivory jelly jewel joint judge juice jumbo kayak knife knock known label labor lance large laser later laugh layer learn lease least leave legal lemon level lever light limit linen liver lobby local lodge logic loose lover lower loyal lucky lunch lyric magic major maker maple march match mayor meant medal media melon mercy merge merit metal meter might minor minus mixed model moist money month moral motor mound mount mouse mouth movie music naive nasty naval nerve never newly night noble noise north novel nurse ocean offer often olive onion opera orbit order organ other otter ought outer owner oxide paint panel panic paper party pasta patch pause peace peach pearl pedal penny phase phone photo piano piece pilot pinch pitch pixel pizza place plain plane plant plate plaza point polar porch pound power press price pride prime print prior prize probe proof proud prove pulse punch pupil queen query quest quick quiet quilt quite quote radar radio raise rally ranch range rapid ratio reach react ready realm rebel refer relax reply rider ridge rifle right rigid risky rival river roast robot rocky rough round route royal rural sadly saint salad sauce scale scare scene scent scope score scout screw sense serve seven shade shake shall shame shape share shark sharp sheep sheet shelf shell shift shine shirt shock shore short shout shown sight silly since sixth sixty skill skirt slate sleep slice slide slope small smart smell smile smoke snack snake solar solid solve sorry sound south space spare spark speak speed spend spice spike spill spine split spoke sport spray squad stack staff stage stair stake stamp stand stare start state steam steel steep steer stick stiff still stock stone stood store storm story stove strap straw strip stuck study stuff style sugar suite sunny super sweet swept swift swing sword table taste teach tempo thank theme thick thing think third thorn three throw thumb tiger tight timer tired title toast today tooth topic torch total touch tough towel tower toxic trace track trade trail train trait treat trend trial tribe trick troop truck truly trunk trust truth tulip twice twist ultra uncle under union unite unity until upper upset urban usage usual valid value valve vapor vault verse video villa vinyl viral visit vital vivid vocal voice voter wagon waist waste watch water weary weave wedge weigh whale wheat wheel where which while white whole whose widow width witch woman world worry worth would wound wrist write wrong yacht young youth zebra'
  ).split(/\s+/);

  /* ---------- State ---------- */
  const isWord = w => typeof w === 'string' && /^[A-Z]{5}$/.test(w);
  const ANSWERS = [...new Set(FALLBACK_WORDS.map(w => w.toUpperCase()).filter(isWord))];
  const ANSWER_SET = new Set(ANSWERS);
  let dictionary = null;         // Set of all valid guesses (null until fetched)

  let state = { secret: '', guesses: [], status: 'playing', hintsUsed: 0, hintPositions: [] };   // status: playing | won | lost
  let current = '';
  let busy = false;              // true while a reveal animation is running
  let stats = loadJSON(LS_STATS, { played: 0, wins: 0, streak: 0, maxStreak: 0, dist: [0, 0, 0, 0, 0, 0] });
  let settings = loadJSON(LS_SETTINGS, {
    hard: false,
    dark: window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches,
    contrast: false,
  });

  /* ---------- DOM ---------- */
  const $ = id => document.getElementById(id);
  const boardEl = $('board');
  const keyboardEl = $('keyboard');
  const toastArea = $('toastArea');
  let rows = [];
  const keyEls = {};

  /* ---------- Storage helpers ---------- */
  function loadJSON(key, fallback) {
    try {
      const v = JSON.parse(localStorage.getItem(key));
      return v && typeof v === 'object' ? { ...fallback, ...v } : fallback;
    } catch { return fallback; }
  }
  function saveJSON(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage unavailable */ }
  }

  /* ---------- Toasts ---------- */
  function toast(message, duration = 1600) {
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    toastArea.prepend(el);
    if (duration > 0) {
      setTimeout(() => {
        el.classList.add('out');
        setTimeout(() => el.remove(), 300);
      }, duration);
    }
    return el;
  }

  /* ---------- Build UI ---------- */
  function buildBoard() {
    boardEl.innerHTML = '';
    rows = [];
    for (let r = 0; r < MAX_GUESSES; r++) {
      const row = document.createElement('div');
      row.className = 'row';
      row.setAttribute('role', 'group');
      row.setAttribute('aria-label', `Guess ${r + 1}`);
      for (let c = 0; c < WORD_LEN; c++) {
        const tile = document.createElement('div');
        tile.className = 'tile';
        row.appendChild(tile);
      }
      boardEl.appendChild(row);
      rows.push(row);
    }
  }

  const KEY_LAYOUT = [
    'QWERTYUIOP'.split(''),
    ['spacer', ...'ASDFGHJKL'.split(''), 'spacer'],
    ['ENTER', ...'ZXCVBNM'.split(''), 'BACK'],
  ];

  function buildKeyboard() {
    keyboardEl.innerHTML = '';
    KEY_LAYOUT.forEach(keys => {
      const rowEl = document.createElement('div');
      rowEl.className = 'key-row';
      keys.forEach(k => {
        if (k === 'spacer') {
          const s = document.createElement('div');
          s.className = 'key-spacer';
          rowEl.appendChild(s);
          return;
        }
        const btn = document.createElement('button');
        btn.className = 'key';
        btn.type = 'button';
        btn.dataset.key = k;
        if (k === 'BACK') {
          btn.classList.add('wide');
          btn.setAttribute('aria-label', 'Backspace');
          btn.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-backspace"/></svg>';
        } else if (k === 'ENTER') {
          btn.classList.add('wide');
          btn.textContent = 'Enter';
        } else {
          btn.textContent = k;
          keyEls[k] = btn;
        }
        // Keep focus off the keys so physical Enter/Space never re-triggers them.
        btn.addEventListener('mousedown', e => e.preventDefault());
        btn.addEventListener('click', () => handleKey(k));
        rowEl.appendChild(btn);
      });
      keyboardEl.appendChild(rowEl);
    });
  }

  /* ---------- Evaluation (duplicate-letter safe) ---------- */
  function evaluate(guess, secret) {
    const result = Array(WORD_LEN).fill('absent');
    const remaining = {};
    // Pass 1: greens, and count the secret's unmatched letters
    for (let i = 0; i < WORD_LEN; i++) {
      if (guess[i] === secret[i]) result[i] = 'correct';
      else remaining[secret[i]] = (remaining[secret[i]] || 0) + 1;
    }
    // Pass 2: yellows only while unmatched copies remain
    for (let i = 0; i < WORD_LEN; i++) {
      if (result[i] === 'correct') continue;
      if (remaining[guess[i]] > 0) {
        result[i] = 'present';
        remaining[guess[i]]--;
      }
    }
    return result;
  }

  /* ---------- Rendering ---------- */
  function paintRowStatic(r) {
    const guess = state.guesses[r];
    const result = guess ? evaluate(guess, state.secret) : null;
    [...rows[r].children].forEach((tile, i) => {
      tile.className = 'tile';
      delete tile.dataset.hint;
      tile.textContent = guess ? guess[i] : '';
      if (result) tile.dataset.state = result[i];
      else delete tile.dataset.state;
    });
  }

  function renderBoard() {
    for (let r = 0; r < MAX_GUESSES; r++) paintRowStatic(r);
    renderCurrent();
  }

  function renderCurrent() {
    if (state.status !== 'playing') return;
    const row = rows[state.guesses.length];
    if (!row) return;
    [...row.children].forEach((tile, i) => {
      const ch = current[i] || '';
      tile.textContent = ch;
      if (ch) tile.dataset.state = 'tbd';
      else delete tile.dataset.state;
      if (!ch && state.hintPositions.includes(i)) {
        tile.dataset.hint = state.secret[i];
        tile.classList.add('hinted');
      } else {
        tile.classList.remove('hinted');
        delete tile.dataset.hint;
      }
    });
  }

  function keyboardStatuses() {
    const rank = { absent: 1, present: 2, correct: 3 };
    const best = {};
    state.guesses.forEach(g => {
      evaluate(g, state.secret).forEach((s, i) => {
        if (!best[g[i]] || rank[s] > rank[best[g[i]]]) best[g[i]] = s;
      });
    });
    return best;
  }

  function renderKeyboard() {
    const best = keyboardStatuses();
    Object.entries(keyEls).forEach(([k, el]) => {
      if (best[k]) el.dataset.state = best[k];
      else delete el.dataset.state;
    });
  }

  /* ---------- Game flow ---------- */
  function pickSecret(previous) {
    let w;
    do { w = ANSWERS[Math.floor(Math.random() * ANSWERS.length)]; }
    while (w === previous && ANSWERS.length > 1);
    return w;
  }

  function persistState() {
    saveJSON(LS_STATE, state);
    updateHintButton();
  }

  /* ---------- Hints ---------- */
  function updateHintButton() {
    const left = MAX_HINTS - state.hintsUsed;
    $('hintBadge').textContent = left;
    $('hintBtn').disabled = state.status !== 'playing' || left <= 0;
  }

  // A word from the answer pool that fits every clue revealed so far
  function suggestWord() {
    const target = state.guesses.map(g => evaluate(g, state.secret).join());
    const fits = ANSWERS.filter(w =>
      !state.guesses.includes(w) &&
      state.guesses.every((g, i) => evaluate(g, w).join() === target[i]));
    const pool = fits.length ? fits : [state.secret];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function useHint() {
    if (busy || state.status !== 'playing' || anyModalOpen()) return;
    if (state.hintsUsed >= MAX_HINTS) return toast('No hints left this round');

    // Positions not yet solved (green) or already hinted
    const solved = new Set();
    state.guesses.forEach(g => { for (let i = 0; i < WORD_LEN; i++) if (g[i] === state.secret[i]) solved.add(i); });
    const options = [];
    for (let i = 0; i < WORD_LEN; i++) if (!solved.has(i) && !state.hintPositions.includes(i)) options.push(i);

    if (state.hintsUsed < MAX_HINTS - 1 && options.length) {
      const i = options[Math.floor(Math.random() * options.length)];
      state.hintPositions.push(i);
      state.hintsUsed++;
      persistState();
      renderCurrent();
      toast(`The ${ordinal(i + 1)} letter is ${state.secret[i]}`, 2600);
    } else {
      const word = suggestWord();
      state.hintsUsed++;
      persistState();
      toast(`Try a word like ${word}`, 3200);
    }
  }

  function startNewGame({ silent = false } = {}) {
    if (busy) return;
    // Abandoning a round in progress counts as a loss (just like giving up).
    if (state.status === 'playing' && state.guesses.length > 0) {
      recordResult(false);
      if (!silent) toast(`Word was ${state.secret}`, 2200);
    }
    state = { secret: pickSecret(state.secret), guesses: [], status: 'playing', hintsUsed: 0, hintPositions: [] };
    current = '';
    persistState();
    renderBoard();
    renderKeyboard();
    closeAllModals();
  }

  function recordResult(won) {
    stats.played++;
    if (won) {
      stats.wins++;
      stats.streak++;
      stats.maxStreak = Math.max(stats.maxStreak, stats.streak);
      stats.dist[state.guesses.length - 1]++;
    } else {
      stats.streak = 0;
    }
    saveJSON(LS_STATS, stats);
  }

  function handleKey(key) {
    if (busy || state.status !== 'playing' || anyModalOpen()) return;
    if (key === 'BACK') {
      current = current.slice(0, -1);
      renderCurrent();
    } else if (key === 'ENTER') {
      submitGuess();
    } else if (current.length < WORD_LEN) {
      current += key;
      renderCurrent();
      const tile = rows[state.guesses.length].children[current.length - 1];
      tile.classList.remove('pop');
      void tile.offsetWidth;            // restart animation
      tile.classList.add('pop');
    }
  }

  function rejectRow(message) {
    const row = rows[state.guesses.length];
    row.classList.remove('shake');
    void row.offsetWidth;
    row.classList.add('shake');
    toast(message);
  }

  const ordinal = n => ['1st', '2nd', '3rd', '4th', '5th'][n - 1] || `${n}th`;

  // Hard mode: reuse every revealed hint
  function hardModeViolation(guess) {
    for (const prev of state.guesses) {
      const res = evaluate(prev, state.secret);
      for (let i = 0; i < WORD_LEN; i++) {
        if (res[i] === 'correct' && guess[i] !== prev[i]) {
          return `${ordinal(i + 1)} letter must be ${prev[i]}`;
        }
      }
      // Required counts of "present" + "correct" letters
      const need = {};
      for (let i = 0; i < WORD_LEN; i++) {
        if (res[i] !== 'absent') need[prev[i]] = (need[prev[i]] || 0) + 1;
      }
      for (const [letter, count] of Object.entries(need)) {
        const have = guess.split('').filter(c => c === letter).length;
        if (have < count) return `Guess must contain ${letter}`;
      }
    }
    return null;
  }

  function isValidWord(w) {
    if (ANSWER_SET.has(w)) return true;
    if (dictionary) return dictionary.has(w);
    return true;   // dictionary not loaded (offline) – accept any 5-letter guess
  }

  async function submitGuess() {
    if (current.length < WORD_LEN) return rejectRow('Not enough letters');
    if (!isValidWord(current)) return rejectRow('Not in word list');
    if (settings.hard) {
      const problem = hardModeViolation(current);
      if (problem) return rejectRow(problem);
    }

    busy = true;
    const guess = current;
    const rowIdx = state.guesses.length;
    const result = evaluate(guess, state.secret);
    state.guesses.push(guess);
    current = '';

    const won = guess === state.secret;
    const lost = !won && state.guesses.length === MAX_GUESSES;
    if (won) state.status = 'won';
    else if (lost) state.status = 'lost';
    persistState();

    await revealRow(rowIdx, result);
    renderKeyboard();

    if (won) {
      const praise = ['Genius', 'Magnificent', 'Impressive', 'Splendid', 'Great', 'Phew'];
      toast(praise[rowIdx], 2200);
      [...rows[rowIdx].children].forEach((t, i) => {
        t.style.animationDelay = `${i * 100}ms`;
        t.classList.add('bounce');
      });
      recordResult(true);
      busy = false;
      setTimeout(() => openModal('statsModal'), 1700);
    } else if (lost) {
      toast(`The word was ${state.secret}`, 0);
      recordResult(false);
      busy = false;
      setTimeout(() => openModal('statsModal'), 1800);
    } else {
      busy = false;
    }
  }

  function revealRow(rowIdx, result) {
    return new Promise(resolve => {
      const tiles = [...rows[rowIdx].children];
      const stagger = FLIP_MS * 0.6;
      tiles.forEach((tile, i) => {
        setTimeout(() => {
          tile.classList.add('flip');
          // Swap colour exactly when the tile is edge-on
          setTimeout(() => { tile.dataset.state = result[i]; }, FLIP_MS / 2);
          setTimeout(() => tile.classList.remove('flip'), FLIP_MS);
        }, i * stagger);
      });
      setTimeout(resolve, (WORD_LEN - 1) * stagger + FLIP_MS + 30);
    });
  }

  /* ---------- Sharing ---------- */
  function buildShareText() {
    const icons = settings.contrast
      ? { correct: '🟧', present: '🟦', absent: '⬛' }
      : { correct: '🟩', present: '🟨', absent: '⬛' };
    const score = state.status === 'won' ? state.guesses.length : 'X';
    const header = `Wordle ${score}/${MAX_GUESSES}${settings.hard ? '*' : ''}${state.hintsUsed ? ` 💡${state.hintsUsed}` : ''}`;
    const grid = state.guesses
      .map(g => evaluate(g, state.secret).map(s => icons[s]).join(''))
      .join('\n');
    return `${header}\n\n${grid}`;
  }

  async function shareResult() {
    const text = buildShareText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for insecure contexts / older browsers
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { /* ignore */ }
      ta.remove();
    }
    toast('Copied results to clipboard');
  }

  /* ---------- Stats modal ---------- */
  function renderStats() {
    $('statPlayed').textContent = stats.played;
    $('statWinPct').textContent = stats.played ? Math.round((stats.wins / stats.played) * 100) : 0;
    $('statStreak').textContent = stats.streak;
    $('statMaxStreak').textContent = stats.maxStreak;

    const max = Math.max(1, ...stats.dist);
    const hl = state.status === 'won' ? state.guesses.length - 1 : -1;
    $('dist').innerHTML = stats.dist.map((n, i) => `
      <div class="dist-row">
        <span class="n">${i + 1}</span>
        <div class="dist-track">
          <div class="dist-bar${i === hl ? ' hl' : ''}" style="width:${Math.max(8, (n / max) * 100)}%">${n}</div>
        </div>
      </div>`).join('');

    $('shareBtn').hidden = state.status === 'playing' || state.guesses.length === 0;
  }

  /* ---------- Modals ---------- */
  function openModal(id) {
    if (id === 'statsModal') renderStats();
    if (id === 'settingsModal') syncSettingsUI();
    const el = $(id);
    el.classList.add('open');
    el.setAttribute('aria-hidden', 'false');
  }
  function closeModal(el) {
    el.classList.remove('open');
    el.setAttribute('aria-hidden', 'true');
  }
  function closeAllModals() { document.querySelectorAll('.modal-backdrop.open').forEach(closeModal); }
  function anyModalOpen() { return !!document.querySelector('.modal-backdrop.open'); }

  /* ---------- Settings ---------- */
  function applySettings() {
    document.documentElement.dataset.theme = settings.dark ? 'dark' : 'light';
    document.documentElement.classList.toggle('contrast', !!settings.contrast);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = settings.dark ? '#000000' : '#f5f5f7';
    saveJSON(LS_SETTINGS, settings);
  }
  function syncSettingsUI() {
    $('hardToggle').checked = !!settings.hard;
    $('darkToggle').checked = !!settings.dark;
    $('contrastToggle').checked = !!settings.contrast;
  }

  /* ---------- Events ---------- */
  function bindEvents() {
    $('newGameBtn').addEventListener('click', () => startNewGame());
    $('playAgainBtn').addEventListener('click', () => startNewGame({ silent: true }));
    $('helpBtn').addEventListener('click', () => openModal('helpModal'));
    $('statsBtn').addEventListener('click', () => openModal('statsModal'));
    $('settingsBtn').addEventListener('click', () => openModal('settingsModal'));
    $('shareBtn').addEventListener('click', shareResult);
    $('hintBtn').addEventListener('click', useHint);

    document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
      backdrop.addEventListener('click', e => {
        if (e.target === backdrop || e.target.closest('[data-close]')) closeModal(backdrop);
      });
    });

    $('hardToggle').addEventListener('change', e => {
      if (state.status === 'playing' && state.guesses.length > 0) {
        e.target.checked = !!settings.hard;
        toast('Hard mode can only be changed at the start of a round', 2200);
        return;
      }
      settings.hard = e.target.checked;
      applySettings();
    });
    $('darkToggle').addEventListener('change', e => { settings.dark = e.target.checked; applySettings(); });
    $('contrastToggle').addEventListener('change', e => { settings.contrast = e.target.checked; applySettings(); });

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeAllModals(); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || anyModalOpen()) return;
      if (e.key === 'Enter') { e.preventDefault(); handleKey('ENTER'); }
      else if (e.key === 'Backspace') { e.preventDefault(); handleKey('BACK'); }
      else if (/^[a-zA-Z]$/.test(e.key)) handleKey(e.key.toUpperCase());
    });
  }

  /* ---------- Remote dictionary ---------- */
  async function loadDictionary() {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(WORDLIST_URL, { signal: ctrl.signal });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const words = text.split(/\s+/).map(w => w.trim().toUpperCase()).filter(isWord);
      if (words.length > 1000) dictionary = new Set([...words, ...ANSWERS]);
    } catch (err) {
      console.warn('Using built-in word list (remote list unavailable):', err);
    } finally {
      clearTimeout(timer);
    }
  }

  /* ---------- Init ---------- */
  function init() {
    applySettings();
    buildBoard();
    buildKeyboard();
    bindEvents();

    // Restore an unfinished / finished game if it looks valid
    const saved = loadJSON(LS_STATE, null);
    const ok = saved && isWord(saved.secret) && Array.isArray(saved.guesses)
      && saved.guesses.length <= MAX_GUESSES && saved.guesses.every(isWord)
      && ['playing', 'won', 'lost'].includes(saved.status);
    if (ok) {
      const hp = Array.isArray(saved.hintPositions)
        ? saved.hintPositions.filter(n => Number.isInteger(n) && n >= 0 && n < WORD_LEN) : [];
      const hu = Number.isInteger(saved.hintsUsed) ? Math.min(Math.max(saved.hintsUsed, 0), MAX_HINTS) : 0;
      state = { secret: saved.secret, guesses: saved.guesses, status: saved.status, hintsUsed: hu, hintPositions: hp };
    } else {
      state = { secret: pickSecret(), guesses: [], status: 'playing', hintsUsed: 0, hintPositions: [] };
    }

    persistState();
    renderBoard();
    renderKeyboard();
    loadDictionary();      // async; the game is playable immediately
  }

  init();
})();
