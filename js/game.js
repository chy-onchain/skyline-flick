/* Skyline Flick — a 75-second booth aim challenge.
   Vanilla JS + Canvas, zero dependencies, zero external assets.
   Runs offline from file:// or any static host. */
(function () {
  'use strict';

  // ------------------------------------------------------------- constants
  var GAME_SECONDS = 75;
  var AUTO_RESET_SECONDS = 30;
  var LEADERBOARD_KEY = 'skylineFlick.leaderboard.v1';
  var LEADERBOARD_MAX = 10;

  // Four phases teach the game while it is played: each banner names the
  // skill and the one rule that changes. No tutorial screen needed.
  var PHASES = [
    { until: 20, name: 'FLICK',      sub: 'Click the sky orbs. Fast.',
      spawnMs: 950, maxOrbs: 2, lifeMs: 2100, radius: 46, speed: 0,   decoyChance: 0 },
    { until: 40, name: 'TRACK',      sub: 'They move now. Lead your clicks.',
      spawnMs: 900, maxOrbs: 3, lifeMs: 2300, radius: 42, speed: 150, decoyChance: 0 },
    { until: 60, name: 'DISCIPLINE', sub: 'Red decoys! Hold your fire.',
      spawnMs: 850, maxOrbs: 3, lifeMs: 2300, radius: 42, speed: 130, decoyChance: 0.32 },
    { until: 75, name: 'FINALE',     sub: 'Smaller. Faster. Everything at once.',
      spawnMs: 700, maxOrbs: 4, lifeMs: 1900, radius: 34, speed: 230, decoyChance: 0.26 }
  ];

  var RANKS = [
    { min: 15000, title: 'SKY ACE' },
    { min: 10000, title: 'SKY PRO' },
    { min: 6000,  title: 'SHARPSHOOTER' },
    { min: 3000,  title: 'CONTENDER' },
    { min: 0,     title: 'ROOKIE' }
  ];

  var reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ------------------------------------------------------------------- DOM
  function $(id) { return document.getElementById(id); }
  var canvas = $('game'), ctx = canvas.getContext('2d');
  var hud = $('hud'), timeTrack = $('time-track');
  var hudScore = $('hud-score'), hudTime = $('hud-time'), hudPhase = $('hud-phase');
  var hudStreak = $('hud-streak'), comboFill = $('combo-fill'), timeFill = $('time-fill');
  var banner = $('banner'), bannerTitle = $('banner-title'), bannerSub = $('banner-sub');
  var screenStart = $('screen-start'), screenPause = $('screen-pause'), screenEnd = $('screen-end');
  var flash = $('flash');

  // ----------------------------------------------------------------- state
  var state = 'attract'; // attract | playing | paused | ended
  var W = 0, H = 0, DPR = 1;
  var orbs = [], particles = [], floaters = [], clouds = [], stars = [], buildings = [];
  var elapsed = 0;            // seconds of game time played
  var lastSpawnAt = -10;      // game-time of last spawn
  var phaseIndex = -1;
  var score = 0, streak = 0, bestStreak = 0;
  var clicks = 0, hits = 0, decoysHit = 0, orbsSpawned = 0, reactionTotalMs = 0;
  var savedThisRun = false, savedEntryId = null;
  var idleSeconds = 0;        // idle time on the score screen
  var attractOrbs = [];
  var shake = 0;

  // ----------------------------------------------------------------- audio
  var audioCtx = null, muted = false;
  function ensureAudio() {
    if (!audioCtx) {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  }
  function tone(freq, durMs, type, gain, slideTo) {
    if (muted || !audioCtx) return;
    var t = audioCtx.currentTime;
    var osc = audioCtx.createOscillator(), g = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + durMs / 1000);
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + durMs / 1000);
    osc.connect(g); g.connect(audioCtx.destination);
    osc.start(t); osc.stop(t + durMs / 1000 + 0.02);
  }
  function sfxHit(multiplier) { tone(520 + multiplier * 90 + streak * 6, 140, 'sine', 0.14, 980 + multiplier * 160); }
  function sfxMiss() { tone(180, 110, 'triangle', 0.05, 120); }
  function sfxDecoy() { tone(220, 260, 'sawtooth', 0.1, 70); }
  function sfxPhase() { tone(440, 160, 'sine', 0.1); setTimeout(function () { tone(660, 200, 'sine', 0.1); }, 110); }
  function sfxEnd() { [523, 659, 784, 1047].forEach(function (f, i) { setTimeout(function () { tone(f, 260, 'sine', 0.12); }, i * 130); }); }

  // --------------------------------------------------------------- scenery
  function buildScenery() {
    clouds = []; stars = []; buildings = [];
    var cloudCount = reducedMotion ? 6 : 14;
    for (var i = 0; i < cloudCount; i++) {
      clouds.push({
        x: Math.random(), y: Math.random() * 0.55,
        scale: 0.6 + Math.random() * 1.5,
        speed: (4 + Math.random() * 10) * (reducedMotion ? 0.25 : 1),
        alpha: 0.10 + Math.random() * 0.20
      });
    }
    for (var s = 0; s < 90; s++) {
      stars.push({ x: Math.random(), y: Math.random() * 0.5, r: Math.random() * 1.6 + 0.4, tw: Math.random() * 6.28 });
    }
    var x = -0.02;
    while (x < 1.02) {
      var bw = 0.035 + Math.random() * 0.055;
      var bh = 0.10 + Math.random() * 0.24;
      var windows = [];
      var cols = Math.max(2, Math.floor(bw * 90)), rows = Math.max(3, Math.floor(bh * 34));
      for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) {
        if (Math.random() < 0.42) windows.push({ c: c / cols, r: r / rows, warm: Math.random() < 0.7 });
      }
      buildings.push({ x: x, w: bw, h: bh, windows: windows, antenna: Math.random() < 0.3 });
      x += bw + 0.004;
    }
    attractOrbs = [];
    for (var a = 0; a < 7; a++) {
      attractOrbs.push({
        x: Math.random(), y: 0.15 + Math.random() * 0.55,
        r: 16 + Math.random() * 26, phase: Math.random() * 6.28,
        drift: 0.4 + Math.random() * 0.8
      });
    }
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize);
  resize(); buildScenery();

  function drawScenery(now, dt) {
    // Dusk sky gradient.
    var sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, '#0a1140');
    sky.addColorStop(0.45, '#27306e');
    sky.addColorStop(0.75, '#6a3d8f');
    sky.addColorStop(1, '#e2603f');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);

    // Low sun glow.
    var sun = ctx.createRadialGradient(W * 0.78, H * 0.82, 10, W * 0.78, H * 0.82, H * 0.55);
    sun.addColorStop(0, 'rgba(255,190,110,0.85)');
    sun.addColorStop(0.25, 'rgba(255,140,90,0.35)');
    sun.addColorStop(1, 'rgba(255,140,90,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, W, H);

    // Stars.
    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var a = 0.35 + 0.4 * Math.abs(Math.sin(now * 0.001 + st.tw));
      ctx.fillStyle = 'rgba(255,255,255,' + a.toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(st.x * W, st.y * H, st.r, 0, 6.283); ctx.fill();
    }

    // Procedural clouds: overlapping soft ellipses, drifting slowly.
    for (var j = 0; j < clouds.length; j++) {
      var cl = clouds[j];
      cl.x += (cl.speed * dt) / Math.max(W, 1);
      if (cl.x > 1.25) cl.x = -0.25;
      var cx = cl.x * W, cy = cl.y * H, s = cl.scale * Math.min(W, H) * 0.09;
      ctx.fillStyle = 'rgba(255,225,235,' + cl.alpha.toFixed(3) + ')';
      ctx.beginPath();
      ctx.ellipse(cx, cy, s * 1.9, s * 0.55, 0, 0, 6.283);
      ctx.ellipse(cx - s * 0.9, cy + s * 0.18, s * 1.1, s * 0.42, 0, 0, 6.283);
      ctx.ellipse(cx + s * 0.95, cy + s * 0.14, s * 1.25, s * 0.48, 0, 0, 6.283);
      ctx.fill();
    }

    // Skyline silhouette with lit windows.
    for (var b = 0; b < buildings.length; b++) {
      var bd = buildings[b];
      var bx = bd.x * W, bw = bd.w * W, bh = bd.h * H, by = H - bh;
      ctx.fillStyle = '#0d1233';
      ctx.fillRect(bx, by, bw, bh);
      if (bd.antenna) {
        ctx.fillRect(bx + bw / 2 - 1, by - H * 0.035, 2, H * 0.035);
        var blink = (Math.sin(now * 0.004 + b) > 0.4) ? 0.95 : 0.15;
        ctx.fillStyle = 'rgba(255,80,90,' + blink + ')';
        ctx.beginPath(); ctx.arc(bx + bw / 2, by - H * 0.038, 2.6, 0, 6.283); ctx.fill();
      }
      for (var wnd = 0; wnd < bd.windows.length; wnd++) {
        var win = bd.windows[wnd];
        ctx.fillStyle = win.warm ? 'rgba(255,205,120,0.85)' : 'rgba(160,225,255,0.8)';
        ctx.fillRect(bx + 4 + win.c * (bw - 9), by + 6 + win.r * (bh - 14), 3.2, 4.4);
      }
    }
  }

  // ------------------------------------------------------------------ orbs
  function currentPhase() {
    for (var i = 0; i < PHASES.length; i++) if (elapsed < PHASES[i].until) return i;
    return PHASES.length - 1;
  }
  function multiplier() { return Math.min(4, 1 + Math.floor(streak / 5)); }

  function spawnOrb(phase) {
    var margin = phase.radius + 26;
    var top = Math.max(120, H * 0.16);
    var bottom = H * 0.82;
    var x = margin + Math.random() * Math.max(10, W - margin * 2);
    var y = top + Math.random() * Math.max(10, bottom - top);
    var angle = Math.random() * Math.PI * 2;
    var isDecoy = Math.random() < phase.decoyChance;
    orbs.push({
      x: x, y: y,
      vx: Math.cos(angle) * phase.speed, vy: Math.sin(angle) * phase.speed * 0.7,
      r: phase.radius * (0.88 + Math.random() * 0.24),
      bornAt: elapsed, life: phase.lifeMs / 1000,
      decoy: isDecoy, wobble: Math.random() * 6.28
    });
    if (!isDecoy) orbsSpawned++;
  }

  function drawOrb(orb, now) {
    var age = elapsed - orb.bornAt;
    var fracLeft = Math.max(0, 1 - age / orb.life);
    var pop = Math.min(1, age / 0.16);
    var scale = 0.4 + 0.6 * (1 - Math.pow(1 - pop, 3));
    var r = orb.r * scale;
    var pulse = reducedMotion ? 1 : 1 + Math.sin(now * 0.008 + orb.wobble) * 0.045;
    r *= pulse;

    ctx.save();
    ctx.translate(orb.x, orb.y);
    if (orb.decoy) {
      // Spiked red decoy: shape + color both say "do not click".
      ctx.rotate(reducedMotion ? 0 : now * 0.0012 + orb.wobble);
      ctx.shadowColor = 'rgba(255,70,85,0.9)'; ctx.shadowBlur = 26;
      ctx.fillStyle = '#c81e30';
      ctx.beginPath();
      for (var i = 0; i < 16; i++) {
        var ang = (i / 16) * Math.PI * 2;
        var rad = i % 2 === 0 ? r * 1.18 : r * 0.72;
        var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath(); ctx.fill();
      ctx.shadowBlur = 0;
      var dg = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
      dg.addColorStop(0, '#ffb3ba'); dg.addColorStop(0.55, '#ff4655'); dg.addColorStop(1, '#8f0f1d');
      ctx.fillStyle = dg;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.72, 0, 6.283); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)'; ctx.lineWidth = Math.max(3, r * 0.11); ctx.lineCap = 'round';
      var xw = r * 0.34;
      ctx.beginPath();
      ctx.moveTo(-xw, -xw); ctx.lineTo(xw, xw);
      ctx.moveTo(xw, -xw); ctx.lineTo(-xw, xw);
      ctx.stroke();
    } else {
      ctx.shadowColor = 'rgba(56,225,255,0.95)'; ctx.shadowBlur = 34;
      var g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.08, 0, 0, r);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(0.35, '#a8f1ff');
      g.addColorStop(0.75, '#38c8ff');
      g.addColorStop(1, '#1b6fd1');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(-r * 0.34, -r * 0.4, r * 0.2, 0, 6.283); ctx.fill();
      // Inner core ring: the "bullseye" that rewards center clicks visually.
      ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, r * 0.45, 0, 6.283); ctx.stroke();
    }
    ctx.restore();

    // Lifetime ring: drains as the orb is about to expire.
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.strokeStyle = orb.decoy ? 'rgba(255,140,150,0.75)' : 'rgba(255,209,102,0.95)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, r + 9, -Math.PI / 2, -Math.PI / 2 + fracLeft * Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function burst(x, y, color, count) {
    if (reducedMotion) count = Math.min(count, 6);
    for (var i = 0; i < count; i++) {
      var a = Math.random() * Math.PI * 2, sp = 90 + Math.random() * 320;
      particles.push({
        x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60,
        life: 0.55 + Math.random() * 0.4, age: 0,
        r: 2 + Math.random() * 4, color: color
      });
    }
  }
  function floater(x, y, text, color, big) {
    floaters.push({ x: x, y: y, text: text, color: color, age: 0, life: 0.95, big: !!big });
  }

  // ------------------------------------------------------------ leaderboard
  function loadLeaderboard() {
    try {
      var raw = window.localStorage.getItem(LEADERBOARD_KEY);
      var list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch (e) { return []; }
  }
  function saveLeaderboard(list) {
    try { window.localStorage.setItem(LEADERBOARD_KEY, JSON.stringify(list)); } catch (e) { /* booth still runs */ }
  }
  function renderLeaderboard(el, emptyEl) {
    var list = loadLeaderboard();
    el.innerHTML = '';
    list.forEach(function (entry, i) {
      var li = document.createElement('li');
      if (entry.id && entry.id === savedEntryId) li.className = 'me';
      var rank = document.createElement('span'); rank.className = 'rank'; rank.textContent = (i + 1) + '.';
      var name = document.createElement('span'); name.className = 'name'; name.textContent = entry.name;
      var pts = document.createElement('span'); pts.textContent = entry.score.toLocaleString('en-US');
      li.appendChild(rank); li.appendChild(name); li.appendChild(pts);
      el.appendChild(li);
    });
    if (emptyEl) emptyEl.classList.toggle('hidden', list.length > 0);
    el.classList.toggle('hidden', list.length === 0);
  }
  function renderAllLeaderboards() {
    renderLeaderboard($('leaderboard-start'), document.querySelector('.leaderboard-empty'));
    renderLeaderboard($('leaderboard-end'), null);
  }

  // ------------------------------------------------------------------ flow
  function show(el, visible) { el.classList.toggle('hidden', !visible); }

  function startGame() {
    ensureAudio();
    state = 'playing';
    elapsed = 0; lastSpawnAt = -10; phaseIndex = -1;
    score = 0; streak = 0; bestStreak = 0;
    clicks = 0; hits = 0; decoysHit = 0; orbsSpawned = 0; reactionTotalMs = 0;
    orbs = []; particles = []; floaters = [];
    savedThisRun = false; savedEntryId = null; idleSeconds = 0;
    show(screenStart, false); show(screenEnd, false); show(screenPause, false);
    show(hud, true); show(timeTrack, true);
    updateHud();
  }

  function endGame() {
    state = 'ended';
    orbs = [];
    show(hud, false); show(timeTrack, false); hideBanner();
    var rank = RANKS.filter(function (r) { return score >= r.min; })[0] || RANKS[RANKS.length - 1];
    $('end-rank').textContent = rank.title;
    $('end-score').textContent = score.toLocaleString('en-US');
    $('stat-accuracy').textContent = clicks ? Math.round((hits / clicks) * 100) + '%' : '—';
    $('stat-reaction').textContent = hits ? Math.round(reactionTotalMs / hits) + ' ms' : '—';
    $('stat-orbs').textContent = hits + ' / ' + orbsSpawned;
    $('stat-streak').textContent = String(bestStreak);
    var input = $('initials'); input.value = ''; input.disabled = false;
    $('btn-save-score').disabled = false;
    show($('save-note'), false);
    idleSeconds = 0;
    $('reset-countdown').textContent = String(AUTO_RESET_SECONDS);
    renderAllLeaderboards();
    show(screenEnd, true);
    sfxEnd();
  }

  function toAttract() {
    state = 'attract';
    orbs = []; particles = []; floaters = [];
    show(screenEnd, false); show(screenPause, false);
    show(hud, false); show(timeTrack, false); hideBanner();
    renderAllLeaderboards();
    show(screenStart, true);
  }

  function pauseGame() {
    if (state !== 'playing') return;
    state = 'paused';
    show(screenPause, true);
  }
  function resumeGame() {
    if (state !== 'paused') return;
    ensureAudio();
    state = 'playing';
    show(screenPause, false);
  }

  var bannerTimer = null;
  function showBanner(phase) {
    bannerTitle.textContent = phase.name;
    bannerSub.textContent = phase.sub;
    banner.classList.remove('hidden', 'leaving');
    // Restart the entrance animation.
    banner.style.animation = 'none'; void banner.offsetWidth; banner.style.animation = '';
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(hideBanner, 1900);
  }
  function hideBanner() {
    if (banner.classList.contains('hidden')) return;
    banner.classList.add('leaving');
    setTimeout(function () { banner.classList.add('hidden'); banner.classList.remove('leaving'); }, 360);
  }

  function updateHud() {
    hudScore.textContent = score.toLocaleString('en-US');
    hudTime.textContent = String(Math.max(0, Math.ceil(GAME_SECONDS - elapsed)));
    var phase = PHASES[Math.max(0, phaseIndex)];
    hudPhase.textContent = phase.name;
    hudStreak.textContent = 'Streak ' + streak + ' · ×' + multiplier();
    comboFill.style.width = ((streak % 5) / 5 * 100) + '%';
    timeFill.style.width = (Math.max(0, 1 - elapsed / GAME_SECONDS) * 100) + '%';
  }

  // ----------------------------------------------------------------- input
  function pointerPos(ev) {
    var rect = canvas.getBoundingClientRect();
    return { x: ev.clientX - rect.left, y: ev.clientY - rect.top };
  }

  canvas.addEventListener('pointerdown', function (ev) {
    ev.preventDefault();
    ensureAudio();
    if (state !== 'playing') return;
    var p = pointerPos(ev);
    clicks++;

    // Topmost orb wins (last drawn = last in array).
    for (var i = orbs.length - 1; i >= 0; i--) {
      var orb = orbs[i];
      var dx = p.x - orb.x, dy = p.y - orb.y;
      if (dx * dx + dy * dy <= Math.pow(orb.r + 6, 2)) {
        orbs.splice(i, 1);
        if (orb.decoy) {
          decoysHit++;
          streak = 0;
          score = Math.max(0, score - 150);
          burst(orb.x, orb.y, '#ff4655', 26);
          floater(orb.x, orb.y - orb.r, 'DECOY −150', '#ff8a95', true);
          flash.className = 'on';
          setTimeout(function () { flash.className = 'off'; }, 90);
          if (!reducedMotion) shake = 9;
          sfxDecoy();
        } else {
          hits++;
          streak++;
          bestStreak = Math.max(bestStreak, streak);
          var reactionMs = (elapsed - orb.bornAt) * 1000;
          reactionTotalMs += reactionMs;
          var speedBonus = Math.round(100 * Math.max(0, 1 - (elapsed - orb.bornAt) / orb.life));
          var centerBonus = Math.round(40 * Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy) / orb.r));
          var gained = (100 + speedBonus + centerBonus) * multiplier();
          score += gained;
          burst(orb.x, orb.y, '#7ceaff', 22);
          burst(orb.x, orb.y, '#ffd166', 8);
          floater(orb.x, orb.y - orb.r - 6, '+' + gained, multiplier() > 1 ? '#ffd166' : '#c9f4ff', multiplier() >= 3);
          sfxHit(multiplier());
        }
        updateHud();
        return;
      }
    }
    // Clean miss: small penalty, streak survives (only decoys break it).
    score = Math.max(0, score - 25);
    floater(p.x, p.y - 14, '−25', 'rgba(220,233,255,0.85)', false);
    sfxMiss();
    updateHud();
  });

  $('btn-play').addEventListener('click', startGame);
  $('btn-again').addEventListener('click', startGame);
  $('btn-resume').addEventListener('click', resumeGame);
  document.addEventListener('keydown', function (ev) {
    if (ev.code === 'Space' || ev.code === 'Enter') {
      if (state === 'attract' && document.activeElement.tagName !== 'INPUT') { ev.preventDefault(); startGame(); }
      else if (state === 'paused') { ev.preventDefault(); resumeGame(); }
    }
    if (ev.code === 'KeyP' || ev.code === 'Escape') {
      if (state === 'playing') pauseGame(); else if (state === 'paused') resumeGame();
    }
    idleSeconds = 0;
  });
  document.addEventListener('pointerdown', function () { idleSeconds = 0; }, true);

  $('initials-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    if (savedThisRun) return;
    var name = ($('initials').value || 'ACE').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'ACE';
    var entry = { id: Date.now() + '-' + Math.random().toString(36).slice(2, 7), name: name, score: score };
    var list = loadLeaderboard();
    list.push(entry);
    list.sort(function (a, b) { return b.score - a.score; });
    list = list.slice(0, LEADERBOARD_MAX);
    saveLeaderboard(list);
    savedThisRun = true; savedEntryId = entry.id;
    $('initials').disabled = true;
    $('btn-save-score').disabled = true;
    show($('save-note'), true);
    renderAllLeaderboards();
    tone(784, 180, 'sine', 0.1, 1175);
  });

  $('btn-mute').addEventListener('click', function () {
    muted = !muted;
    this.textContent = muted ? '🔇' : '🔊';
    this.setAttribute('aria-label', muted ? 'Unmute sound' : 'Mute sound');
    if (!muted) ensureAudio();
  });
  $('btn-fullscreen').addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) pauseGame();
  });

  // ------------------------------------------------------------------ loop
  var lastTs = null;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (lastTs === null) lastTs = ts;
    var dt = Math.min(0.05, (ts - lastTs) / 1000);
    lastTs = ts;

    ctx.save();
    if (shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      shake *= Math.pow(0.001, dt); // fast decay
    } else shake = 0;

    drawScenery(ts, state === 'paused' ? 0 : dt);

    if (state === 'attract' || state === 'ended') {
      // Gentle floating orbs behind the panels: the booth attract loop.
      for (var i = 0; i < attractOrbs.length; i++) {
        var ao = attractOrbs[i];
        var bob = reducedMotion ? 0 : Math.sin(ts * 0.001 * ao.drift + ao.phase) * 14;
        drawOrb({ x: ao.x * W, y: ao.y * H + bob, r: ao.r, bornAt: elapsed - 0.4, life: 4, decoy: false, wobble: ao.phase }, ts);
      }
    }

    if (state === 'playing') {
      elapsed += dt;
      if (elapsed >= GAME_SECONDS) { elapsed = GAME_SECONDS; updateHud(); endGame(); }
      else {
        var idx = currentPhase();
        if (idx !== phaseIndex) {
          phaseIndex = idx;
          showBanner(PHASES[idx]);
          sfxPhase();
          lastSpawnAt = elapsed - 10; // spawn immediately into the new phase
        }
        var phase = PHASES[phaseIndex];
        var realOrbs = orbs.filter(function (o) { return !o.decoy; }).length;
        if (elapsed - lastSpawnAt >= phase.spawnMs / 1000 && orbs.length < phase.maxOrbs + 1) {
          // Guarantee at least one real target is usually on screen.
          if (realOrbs === 0 || orbs.length < phase.maxOrbs) { spawnOrb(phase); lastSpawnAt = elapsed; }
        }
        // Move + expire.
        for (var k = orbs.length - 1; k >= 0; k--) {
          var orb = orbs[k];
          orb.x += orb.vx * dt; orb.y += orb.vy * dt;
          if (orb.x < orb.r + 8 || orb.x > W - orb.r - 8) orb.vx *= -1;
          if (orb.y < 110 + orb.r || orb.y > H * 0.86) orb.vy *= -1;
          orb.x = Math.max(orb.r + 8, Math.min(W - orb.r - 8, orb.x));
          orb.y = Math.max(110 + orb.r, Math.min(H * 0.86, orb.y));
          if (elapsed - orb.bornAt >= orb.life) {
            if (!orb.decoy) floater(orb.x, orb.y, 'missed', 'rgba(220,233,255,0.55)', false);
            orbs.splice(k, 1);
          }
        }
        updateHud();
      }
    }

    if (state === 'ended') {
      idleSeconds += dt;
      var remain = Math.max(0, Math.ceil(AUTO_RESET_SECONDS - idleSeconds));
      $('reset-countdown').textContent = String(remain);
      if (idleSeconds >= AUTO_RESET_SECONDS) toAttract();
    }

    // Orbs (also drawn frozen while paused).
    if (state === 'playing' || state === 'paused') {
      for (var m = 0; m < orbs.length; m++) drawOrb(orbs[m], ts);
    }

    // Particles.
    for (var p = particles.length - 1; p >= 0; p--) {
      var pt = particles[p];
      pt.age += dt;
      if (pt.age >= pt.life) { particles.splice(p, 1); continue; }
      pt.x += pt.vx * dt; pt.y += pt.vy * dt; pt.vy += 520 * dt;
      ctx.globalAlpha = 1 - pt.age / pt.life;
      ctx.fillStyle = pt.color;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Floating score text.
    ctx.textAlign = 'center';
    for (var f = floaters.length - 1; f >= 0; f--) {
      var fl = floaters[f];
      fl.age += dt;
      if (fl.age >= fl.life) { floaters.splice(f, 1); continue; }
      ctx.globalAlpha = 1 - Math.pow(fl.age / fl.life, 2);
      ctx.font = '900 ' + (fl.big ? 40 : 28) + 'px ' + getComputedStyle(document.body).fontFamily;
      ctx.fillStyle = fl.color;
      ctx.shadowColor = 'rgba(0,0,30,0.7)'; ctx.shadowBlur = 8;
      ctx.fillText(fl.text, fl.x, fl.y - fl.age * 64);
      ctx.shadowBlur = 0;
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  renderAllLeaderboards();
  requestAnimationFrame(frame);
})();
