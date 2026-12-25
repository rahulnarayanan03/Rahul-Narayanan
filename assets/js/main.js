(() => {
  const root = document.documentElement;
  const header = document.querySelector('[data-header]');
  const themeButton = document.querySelector('[data-theme-toggle]');
  const navLinksBox = document.querySelector('[data-nav-links]');
  const navLinks = [...document.querySelectorAll('.nav-link[href^="#"]')];
  const themeColour = document.querySelector('meta[name="theme-color"]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

  /* ---------------- Theme ---------------- */
  // Keep the browser toolbar stable and avoid capturing a full-page snapshot on Samsung Internet.
  const samsungInternet = /SamsungBrowser\//i.test(navigator.userAgent);
  const themeChanged = new Set();
  const applyThemeUi = () => {
    const theme = root.dataset.theme;
    choices.forEach(el => el.setAttribute('aria-pressed', String(el.dataset.choice === theme)));
    themeButton.setAttribute('aria-label', 'Choose theme, current theme ' + choices.find(el => el.dataset.choice === theme).textContent);
    if (!samsungInternet) themeColour?.setAttribute('content', getComputedStyle(root).getPropertyValue('--board').trim());
    themeChanged.forEach((fn) => fn());
  };
  const menu = document.getElementById('theme-options');
  const choices = [...menu.querySelectorAll('[data-choice]')];
  function displayMenu(open) {
    menu.hidden = !open;
    themeButton.setAttribute('aria-expanded', String(open));
    if (open) choices.find(el => el.dataset.choice === root.dataset.theme).focus({preventScroll:true});
  }
  const dismissThemeMenu = () => displayMenu(false);
  window.addEventListener('blur', dismissThemeMenu);
  window.addEventListener('pagehide', dismissThemeMenu);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) dismissThemeMenu();
  });
  themeButton.addEventListener('click', () => displayMenu(menu.hidden));
  document.addEventListener('pointerdown', e => {
    if (!menu.hidden && !themeButton.parentElement.contains(e.target)) displayMenu(false);
  });
  document.addEventListener('focusin', e => {
    if (!menu.hidden && !themeButton.parentElement.contains(e.target)) displayMenu(false);
  });
  document.addEventListener('keydown', e => {
    if (!menu.hidden && e.key === 'Escape') { displayMenu(false); themeButton.focus({preventScroll:true}); }
  });
  function chooseTheme(value) {
    displayMenu(false);
    themeButton.focus({preventScroll:true});
    if (value === root.dataset.theme || themeTransition) return;
    const toggleTheme = () => {
    root.dataset.theme = value;
    try { localStorage.setItem('rn-theme', root.dataset.theme); } catch { /* theme still applies for this visit */ }
    applyThemeUi();
  };

    if (reduceMotion.matches) return toggleTheme();
    if (!samsungInternet && document.startViewTransition) {
      if (themeTransition) return;
      themeTransition = document.startViewTransition(toggleTheme);
      themeTransition.finished.catch(() => {}).finally(() => { themeTransition = null; });
      return;
    }
    // Fade colours in place on Samsung Internet and browsers without snapshots.
    root.classList.add('theme-fade');
    toggleTheme();
    clearTimeout(fadeEnd);
    fadeEnd = setTimeout(() => root.classList.remove('theme-fade'), 710);
  }
  let fadeEnd, themeTransition;
  choices.forEach(el => el.addEventListener('click', () => chooseTheme(el.dataset.choice)));
  const linkedInProfiles = Array.from(document.querySelectorAll('a[href^="https://www.linkedin.com/in/"]'),
    link => ({ link, web: link.href }));
  const syncLinkedIn = () => {
    const app = samsungInternet && /Android/i.test(navigator.userAgent);
    for (const { link, web } of linkedInProfiles) {
      link.target = app || root.dataset.device === 'phone' || root.dataset.input === 'touch' ? '_self' : '_blank';
      link.href = app
        ? web.replace('https://', 'intent://') + '#Intent;scheme=https;package=com.linkedin.android;S.browser_fallback_url=' + encodeURIComponent(web) + ';end'
        : web;
    }
  };
  syncLinkedIn();
  new MutationObserver(syncLinkedIn).observe(root, {attributes:true, attributeFilter:['data-device','data-input']});

  /* ---------------- Live device detection ----------------
     rnClassify() (defined in <head>) sets data-device / data-input / data-orient / data-layout
     on <html>. Re-run it whenever the screen, rotation or input type can change. */
  const refreshDevice = () => window.rnClassify && window.rnClassify();
  window.addEventListener('resize', refreshDevice, { passive: true });
  window.addEventListener('orientationchange', refreshDevice);
  ['(pointer: coarse)', '(hover: hover)', '(orientation: portrait)'].forEach((q) => {
    const m = window.matchMedia(q);
    if (m.addEventListener) m.addEventListener('change', refreshDevice);
  });

  /* ---------------- Back to top (brand and footer) ---------------- */
  document.querySelectorAll('.brand, [data-top]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      history.replaceState(null, '', location.pathname + location.search);
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    });
  });

  /* A single continuous glass selection follows the pointer or keyboard.
     Its offset is local to the scrollable link row, including on phones. */
  const bubble = navLinksBox.querySelector('.nav-bubble');
  let hovered = null, focused = null, active = null, destination = null;
  let settleTimer, slideFrame;
  const alignBubble = () => {
    const desktop = root.dataset.device === 'desktop';
    const link = desktop ? active : hovered || focused || destination || active;
    bubble.classList.toggle('tracking', Boolean(hovered || focused));
    if (link) {
      bubble.style.setProperty('--bubble-x', link.offsetLeft + 'px');
      bubble.style.setProperty('--bubble-width', link.offsetWidth + 'px');
      bubble.style.setProperty('--bubble-height', link.offsetHeight + 'px');
    }
    // Fade in at the first target. Only animate position between visible links.
    if (!link) {
      cancelAnimationFrame(slideFrame);
      bubble.classList.remove('placed', 'sliding');
    } else if (!bubble.classList.contains('placed')) {
      bubble.classList.add('placed');
      slideFrame = requestAnimationFrame(() => bubble.classList.add('sliding'));
    }
  };
  const finishTravel = () => {
    clearTimeout(settleTimer);
    destination = null;
    alignBubble();
  };
  const travelTo = link => {
    destination = link;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(finishTravel, 1200);
    alignBubble();
  };
  navLinks.forEach(link => {
    link.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      if (hovered !== link) {
        hovered = link;
        alignBubble();
      }
      // Keep the highlight static within the moving bubble to avoid repainting on every pointer event.
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) {
        focused = link;
        hovered = null;
        alignBubble();
      }
    });
    link.addEventListener('blur', () => {
      if (focused === link) { focused = null; alignBubble(); }
    });
    link.addEventListener('click', e => {
      if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) travelTo(link);
    });
  });
  navLinksBox.addEventListener('pointerleave', () => {
    hovered = null;
    alignBubble();
  });
  window.addEventListener('resize', alignBubble);
  document.fonts?.ready.then(alignBubble);
  if ('ResizeObserver' in window) {
    const navObserver = new ResizeObserver(alignBubble);
    [navLinksBox, ...navLinks].forEach(el => navObserver.observe(el));
  }

  /* ---------------- Header state and scroll-spy ---------------- */
  const sections = navLinks.map((l) => document.querySelector(l.getAttribute('href'))).filter(Boolean);
  let ticking = false;
  let lastActive = null;
  let activationLines = [];
  const measureActivation = () => {
    const padding = parseFloat(getComputedStyle(root).scrollPaddingTop) || header.getBoundingClientRect().bottom;
    activationLines = sections.map(section => root.dataset.device === 'desktop'
      ? padding + parseFloat(getComputedStyle(section).scrollMarginTop) + 0.5
      : padding + 2);
  };
  measureActivation();
  const onScroll = () => {
    ticking = false;


    let current = null;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top <= activationLines[i]) current = s; });
    // At the very bottom, the last section is always the active one.
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - (root.dataset.device === 'desktop' ? 0.5 : 4)) current = sections[sections.length - 1];
    if (window.scrollY < 120) current = null;

    header?.classList.toggle('is-scrolled', window.scrollY > 8);
    if (destination) {
      clearTimeout(settleTimer);
      settleTimer = setTimeout(finishTravel, 130);
    }
    if (current === lastActive) return;
    lastActive = current;
    root.dataset.activeSection = current?.id || '';
    document.dispatchEvent(new Event('portfolio-section'));
    navLinks.forEach((l) => {
      const on = current && l.getAttribute('href') === '#' + current.id;
      l.classList.toggle('active', !!on);
      if (on) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
    });
    active = navLinks.find(l => l.classList.contains('active')) || null;
    // A stationary pointer should not pin the bubble during manual scrolling.
    if (!destination) { hovered = null; focused = null; }
    alignBubble();
    const activeLink = destination || active;
    if (activeLink && root.dataset.device === 'phone' && navLinksBox) {
      navLinksBox.scrollTo({ left: activeLink.offsetLeft - (navLinksBox.clientWidth - activeLink.offsetWidth) / 2, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    }
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  window.addEventListener('resize', () => { measureActivation(); onScroll(); });
  document.fonts?.ready.then(() => { measureActivation(); onScroll(); });
  onScroll();

  /* ---------------- Cost comparison bars: replay after leaving view ---------------- */
  const scale = document.querySelector('[data-scale]');
  if (scale) {
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach(en => {
          // Reset only once completely off screen; small scrolls don't restart it.
          if (!en.isIntersecting) scale.classList.remove('is-in');
          else if (en.intersectionRatio >= 0.30) scale.classList.add('is-in');
        });
      }, { threshold: [0, 0.30] });
      io.observe(scale);
    } else {
      scale.classList.add('is-in');
    }
  }

  /* ==========================================================================
     Hero: 2D LiDAR simulation.
     A sensor rotates and ray-casts against the walls of a room. Each return is a
     point that fades like a phosphor trace. Rays that hit the obstacle are drawn gold.
     Only a visible cursor ring can produce a gold return.
     ========================================================================== */
  // Delay canvas creation until the page actually has a non-phone layout.
  const isPhone = () => root.dataset.device === 'phone';
  function initScan() {
  const hero = document.querySelector('[data-hero]');
  const canvas = document.querySelector('[data-lidar]');
  if (!hero || !canvas || !canvas.getContext) { applyThemeUi(); return; }

  const ctx = canvas.getContext('2d');
  if (!ctx) { applyThemeUi(); return; }
  const field = canvas.parentElement;
  // The small pointer remains native. The ring is a separate paint layer
  // behind the LiDAR canvas and hero copy so it cannot cover dots or text.
  const ring = hero.querySelector('[data-pointer-ring]');
  const FADE_LEVELS = 32;
  const RING_OPACITY = 0.45;
  let ringLevel = 0;
  const sizeRing = () => {
    const centre = ringRadius + 3;
    const size = centre * 2;
    ring.setAttribute('viewBox', `0 0 ${size} ${size}`);
    ring.style.width = size + 'px';
    ring.style.height = size + 'px';
    for (const circle of ring.querySelectorAll('circle')) {
      circle.setAttribute('cx', centre);
      circle.setAttribute('cy', centre);
      circle.setAttribute('r', ringRadius);
    }
  };
  const positionRing = () => {
    const centre = ringRadius + 3;
    ring.style.transform = `translate3d(${target.x - centre}px, ${target.y - centre}px, 0)`;
  };
  let left = 0, top = 0, width = 0, height = 0;
  const TAU = Math.PI * 2;
  let STEP = (0.55 * Math.PI) / 180;         // angular resolution (coarser on phones to save battery)
  const SPIN = 2.1;                          // radians per second
  const LIFE = 3.6;                          // seconds a return stays visible
  const MAX_RANGE = 4000;

  let W = 0, H = 0, dpr = 1, narrow = false, unit = 1;
  let sensor = { x: 0, y: 0 };
  let room = { l: 0, t: 0, r: 0, b: 0 };
  let fixedSegs = [];
  let ringRadius = 0;
  let points = [];
  let angle = -Math.PI / 2;
  let tPrev = 0, tClock = 0;
  let pointerIn = false, lastPointerMove = -Infinity;
  const target = { x: 0, y: 0 };
  const ringInput = window.matchMedia('(hover: hover) and (pointer: fine)');
  let running = false, visible = true, rafId = 0;
  let col = { signal: '#72bdff', gold: '#e6c15a', ink: '#e8eee5' };

  const readColours = () => {
    const cs = getComputedStyle(root);
    col = {
      signal: cs.getPropertyValue('--scan').trim() || col.signal,
      cursorReturn: cs.getPropertyValue('--cursor-return').trim(),
      gold: cs.getPropertyValue('--target').trim() || col.gold,
      ink: cs.getPropertyValue('--ink').trim() || col.ink,
    };

  };

  const rectSegs = (x, y, w, h) => [[x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]];
  const polySegs = (cx, cy, r, n, rot = 0) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a0 = rot + (i / n) * TAU, a1 = rot + ((i + 1) / n) * TAU;
      out.push([cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r]);
    }
    return out;
  };

  const build = () => {
    const rect = field.getBoundingClientRect();
    W = Math.max(1, Math.round(rect.width));
    H = Math.max(1, Math.round(rect.height));
    // Layout and cost follow what the page detected about this device.
    narrow = root.dataset.layout === 'stacked';
    const phone = root.dataset.device === 'phone';
    STEP = ((phone ? 0.85 : 0.55) * Math.PI) / 180;
    unit = (parseFloat(getComputedStyle(root).fontSize) || 18) / 18;   // follows the fluid root size
    const stageH = parseFloat(getComputedStyle(root).getPropertyValue('--stage-h')) || 320;
    if (narrow) {
      const pad = Math.max(14, 14 * unit);
      room = { l: pad, t: Math.max(H * 0.45, H - stageH - 24), r: W - pad, b: H - 56 };
    } else {
      room = { l: W * 0.5, t: 96 * unit, r: W - 40 * unit, b: H - 104 };
    }
    const rw = room.r - room.l, rh = room.b - room.t;
    sensor = { x: room.l + rw * (narrow ? 0.5 : 0.62), y: room.t + rh * (narrow ? 0.56 : 0.54) };

    // Use the original hero coordinates but allocate pixels only for the moving scan.
    field.style.setProperty('--sx', sensor.x + 'px');
    field.style.setProperty('--sy', sensor.y + 'px');
    left = Math.floor(room.l) - 3;
    top = Math.floor(room.t) - 3;
    width = Math.ceil(room.r) - left + 3;
    height = Math.ceil(room.b) - top + 3;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5, Math.sqrt(1000000 / (width * height)));
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    Object.assign(canvas.style, { left: left + 'px', top: top + 'px', width: width + 'px', height: height + 'px' });
    ctx.setTransform(dpr, 0, 0, dpr, -left * dpr, -top * dpr);

    // Room: outer walls plus furniture-like obstacles, placed relative to the room so it scales.
    fixedSegs = [
      ...rectSegs(room.l, room.t, rw, rh),
      ...rectSegs(room.l + rw * 0.08, room.t + rh * 0.12, rw * 0.16, rh * 0.18),        // cabinet
      ...rectSegs(room.l + rw * 0.1, room.t + rh * 0.68, rw * 0.22, rh * 0.12),        // bench
      ...polySegs(room.l + rw * 0.84, room.t + rh * 0.24, Math.min(rw, rh) * 0.06, 14),// column
      [room.l + rw * 0.52, room.t, room.l + rw * 0.52, room.t + rh * 0.3],             // partition
      [room.l + rw * 0.52, room.t + rh * 0.3, room.l + rw * 0.62, room.t + rh * 0.3],
      ...polySegs(room.l + rw * 0.8, room.t + rh * 0.8, Math.min(rw, rh) * 0.07, 4, Math.PI / 6), // crate
    ];
    const baseRadius = (narrow ? 18 : 24) * unit;
    ringRadius = Math.round(baseRadius + 9);
    sizeRing();
    points = [];
    readColours();
  };

  const castRay = (a) => {
    const dx = Math.cos(a), dy = Math.sin(a);
    let best = MAX_RANGE, hit = 0;
    for (let i = 0; i < fixedSegs.length; i++) {
      const s = fixedSegs[i];
      const sx = s[2] - s[0], sy = s[3] - s[1];
      const den = dx * sy - dy * sx;
      if (Math.abs(den) < 1e-9) continue;
      const qx = s[0] - sensor.x, qy = s[1] - sensor.y;
      const t = (qx * sy - qy * sx) / den;
      const u = (qx * dy - qy * dx) / den;
      if (t > 0.5 && t < best && u >= 0 && u <= 1) best = t;
    }
    // Intersect the same circle as the native cursor. Use the exit point
    // only when the sensor is inside, and keep any closer wall in front.
    if (pointerIn) {
      const ox = target.x - sensor.x, oy = target.y - sensor.y;
      const along = ox * dx + oy * dy;
      const across = ox * dy - oy * dx;
      const chord2 = ringRadius * ringRadius - across * across;
      if (chord2 >= 0) {
        const half = Math.sqrt(chord2);
        const inside = ox * ox + oy * oy < ringRadius * ringRadius;
        const t = inside ? along + half : along - half;
        if (t >= 0 && t < best) {
          best = t;
          hit = inside ? -1 : 1;
        }
      }
    }
    return { x: sensor.x + dx * best, y: sensor.y + dy * best, d: best, hit };
  };

  const addReturn = (a, now) => {
    const { x, y, d, hit } = castRay(a);
    if (d >= MAX_RANGE) return;
    // Place the dot on the sensor-facing side once, when the ray hits.
    // Its position stays fixed as the pointer moves and the trace fades.
    const offset = hit ? hit * (1 + 1.5 * unit) / ringRadius : 0;
    points.push({
      x: x + (x - target.x) * offset,
      y: y + (y - target.y) * offset,
      t: now, hit
    });
  };

  const FADE_BUCKETS = 32;
  const buckets = Array.from({ length: 2 * FADE_BUCKETS }, () => []);
  const drawFrame = (now, sweepAngle, showBeam) => {
    for (const bucket of buckets) bucket.length = 0;
    ctx.clearRect(left, top, width, height);
    // Match the original subtle beam, independent of the static grid.
    ctx.globalAlpha = 0.05;

    // Sweep wedge: a fan through the real ray hits, so it only lights the room
    if (showBeam) {
      const span = 0.6, slices = 8;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(sensor.x, sensor.y);
      for (let i = 0; i <= slices; i++) {
        const a = sweepAngle - span + (span * i) / slices;
        const r = castRay(a);
        ctx.lineTo(r.x, r.y);
      }
      ctx.closePath();
      ctx.fillStyle = hexA(col.signal, 0.16);
      ctx.fill();
      const lead = castRay(sweepAngle);
      ctx.strokeStyle = hexA(col.signal, 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(sensor.x, sensor.y); ctx.lineTo(lead.x, lead.y); ctx.stroke();
      ctx.restore();
    }

    // Keep all recorded returns at full visibility for their lifetime,
    // including blue wall points underneath the moving ring.
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const age = (now - p.t) / LIFE;
      if (age >= 1) continue;
      const a = Math.pow(1 - age, 1.4) * (p.hit ? 1 : 0.9);
      const level = Math.min(FADE_BUCKETS - 1, Math.floor(a * FADE_BUCKETS));
      if (level > 0) buckets[(p.hit ? FADE_BUCKETS : 0) + level].push(p);
    }
    for (let kind = 0; kind < 2; kind++) {
      ctx.fillStyle = kind ? (col.cursorReturn || col.gold) : col.signal;
      const size = (kind ? 3 : 2.4) * unit;
      for (let level = 1; level < FADE_BUCKETS; level++) {
        const bucket = buckets[kind * FADE_BUCKETS + level];
        if (!bucket.length) continue;
        ctx.globalAlpha = (level + 0.5) / FADE_BUCKETS;
        ctx.beginPath();
        for (const p of bucket) ctx.rect(p.x - size / 2, p.y - size / 2, size, size);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;

    // Sensor
    ctx.fillStyle = col.gold;
    ctx.beginPath(); ctx.arc(sensor.x, sensor.y, 5, 0, TAU); ctx.fill();
    ctx.strokeStyle = col.gold; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(sensor.x, sensor.y, 12, 0, TAU); ctx.stroke();
    ctx.globalAlpha = 1;
  };

  function hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
    const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${a})`;
  }

  const frame = (ms) => {
    rafId = 0;
    if (!running) return;
    // A still pointer needs fewer redraws; keep full-rate motion during interaction.
    // Wall returns still sample the same angular resolution and decay time.
    const elapsed = ms - tPrev;
    if (elapsed < 1000 / (pointerIn && ms - lastPointerMove < 180 ? 60 : 30) - 0.7) {
      rafId = requestAnimationFrame(frame);
      return;
    }
    const dt = Math.min(0.1, elapsed / 1000);
    tPrev = ms; tClock += dt;
    const now = tClock;

    const sweep = SPIN * dt;
    const n = Math.max(1, Math.ceil(sweep / STEP));
    for (let i = 1; i <= n; i++) addReturn(angle + (sweep * i) / n, now);
    angle = (angle + sweep) % TAU;

    // Drop expired returns in place
    let w = 0;
    for (let i = 0; i < points.length; i++) if (now - points[i].t < LIFE) points[w++] = points[i];
    points.length = w;

    drawFrame(now, angle, true);
    rafId = requestAnimationFrame(frame);
  };

  const start = () => {
    if (isPhone() || running || reduceMotion.matches || !visible || document.hidden) return;
    running = true;
    tPrev = performance.now();
    rafId = requestAnimationFrame(frame);
  };
  const stop = () => {
    running = false;
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
  };

  // Reduced motion: render one complete scan and leave it still.
  const drawStatic = () => {
    points = [];
    for (let a = 0; a < TAU; a += STEP) addReturn(a, 0);
    const now = 0;
    // Show returns at a fixed, readable strength.
    points.forEach((q) => { q.t = now - LIFE * 0.25; });
    drawFrame(now, 0, false);
  };

  const setup = () => {
    stop();
    if (isPhone()) { stopTracking(); return; }
    build();
    measurePointerGeometry();
    syncTarget();
    if (reduceMotion.matches) {
      drawStatic();
    } else {
      // Seed the fading room so it is visible even before the first rotation.
      for (let a = STEP; a <= TAU; a += STEP) addReturn(angle + a, tClock - (TAU - a) / SPIN);
      drawFrame(tClock, angle, true);
      start();
    }
  };

  // Keep the ring a separate compositor layer, with no easing or frame-loop
  // interpolation. Geometry is cached on layout changes, not on pointermove.
  const nav = header.querySelector('.nav');
  let clientX = 0, clientY = 0, pointerKnown = false;
  let geometry = null;
  const measurePointerGeometry = () => {
    const rect = field.getBoundingClientRect();
    geometry = {
      left: rect.left + window.scrollX,
      top: rect.top + window.scrollY,
      width: rect.width, height: rect.height,
      nav: nav.getBoundingClientRect(),
      dock: root.dataset.device === 'phone' ? navLinksBox.getBoundingClientRect() : null,
    };
  };
  const edgeFade = distance => {
    const p = Math.max(0, Math.min(1, distance / (ringRadius + 1.75)));
    return p * p * (3 - 2 * p);
  };
  const navFade = rect => {
    const cap = rect.height / 2;
    const dx = Math.max(rect.left + cap - clientX, 0, clientX - rect.right + cap);
    const dy = clientY - rect.top - cap;
    return edgeFade(Math.hypot(dx, dy) - cap);
  };
  const showRing = level => {
    if (ringLevel === level) return;
    ringLevel = level;
    const show = level > 0;
    if (pointerIn !== show) {
      pointerIn = show;
      if (!show) points = points.filter(p => !p.hit);
      hero.classList.toggle('has-ring', show);
    }
    ring.style.opacity = String(RING_OPACITY * level / FADE_LEVELS);
  };
  const syncTarget = () => {
    if (isPhone() || !geometry || !pointerKnown || !ringInput.matches || reduceMotion.matches || document.hidden) return showRing(0);
    target.x = clientX + window.scrollX - geometry.left;
    target.y = clientY + window.scrollY - geometry.top;
    const edge = Math.min(target.x, target.y, geometry.width - target.x, geometry.height - target.y);
    if (edge <= 0) return showRing(0);
    const fade = Math.min(edgeFade(edge), navFade(geometry.nav), geometry.dock ? navFade(geometry.dock) : 1);
    const level = Math.round(FADE_LEVELS * fade);
    if (level) positionRing();
    showRing(level);
  };
  const trackPointer = e => {
    if (e.pointerType === 'touch') return stopTracking();
    if (pointerKnown && clientX === e.clientX && clientY === e.clientY) return;
    clientX = e.clientX;
    clientY = e.clientY;
    pointerKnown = true;
    lastPointerMove = performance.now();
    syncTarget();
  };
  const stopTracking = () => { pointerKnown = false; showRing(0); };
  window.addEventListener('pointermove', trackPointer, { passive: true });
  // Where supported, raw samples reduce the wait for the next pointermove.
  // Duplicate samples are ignored. The native pointer is never replaced.
  if ('onpointerrawupdate' in window) window.addEventListener('pointerrawupdate', trackPointer, { passive: true });
  window.addEventListener('pointerout', e => { if (!e.relatedTarget) stopTracking(); }, { passive: true });
  window.addEventListener('pointercancel', stopTracking, { passive: true });
  window.addEventListener('blur', stopTracking);
  ringInput.addEventListener?.('change', stopTracking);
  window.addEventListener('scroll', syncTarget, { passive: true });
  window.addEventListener('resize', () => { measurePointerGeometry(); syncTarget(); }, { passive: true });

  let queued = false;
  const scheduleSetup = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; setup(); });
  };
  if ('ResizeObserver' in window) {
    new ResizeObserver(scheduleSetup).observe(field);
    const geometryObserver = new ResizeObserver(() => { measurePointerGeometry(); syncTarget(); });
    geometryObserver.observe(nav);
    geometryObserver.observe(navLinksBox);
  }
  else window.addEventListener('resize', scheduleSetup);

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; visible ? start() : stop(); }, { threshold: 0 }).observe(canvas);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { stopTracking(); stop(); }
    else start();
  });
  reduceMotion.addEventListener?.('change', setup);
  themeChanged.add(() => {
    readColours();
    if (!isPhone() && W) reduceMotion.matches ? drawStatic() : drawFrame(tClock, angle, true);
  });

  new MutationObserver(scheduleSetup).observe(root, { attributes: true, attributeFilter: ['data-layout', 'data-device'] });

  applyThemeUi();
  scheduleSetup();
  }
  if (isPhone()) {
    applyThemeUi();
    const deviceObserver = new MutationObserver(() => {
      if (isPhone()) return;
      deviceObserver.disconnect();
      initScan();
    });
    deviceObserver.observe(root, { attributes: true, attributeFilter: ['data-device'] });
  } else initScan();
})();

/* Replay each project while its illustration is visible. */
(() => {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const visible = new Set();
  const timers = new Map();
  function update(art) {
    const card = art.closest('.feature');
    const stop = () => card.classList.remove('playing');
    if (document.documentElement.dataset.activeSection !== 'projects' || motion.matches || document.hidden || !visible.has(art)) {
      clearTimeout(timers.get(art));
      timers.delete(art);
      stop();
      return;
    }
    if (timers.has(art)) return;
    const play = () => {
      card.classList.add('playing');
      timers.set(art, setTimeout(() => {
        stop();
        timers.set(art, setTimeout(play, 500));
      }, 4500));
    };
    play();
  }
  const graphics = document.querySelectorAll('.feature .feature-art');
  const refresh = () => graphics.forEach(update);
  document.addEventListener('portfolio-section', refresh);
  document.addEventListener('visibilitychange', refresh);
  motion.addEventListener('change', refresh);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio >= 0.2) visible.add(entry.target);
        else visible.delete(entry.target);
        update(entry.target);
      }
    }, { threshold: 0.2 });
    graphics.forEach(art => observer.observe(art));
  } else {
    graphics.forEach(art => visible.add(art));
    refresh();
  }
})();
