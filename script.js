/* ============================================================
   PORTFOLIO — script.js
   Technical-industrial interactive layer
   ============================================================ */

(function () {
  'use strict';

  /* ── Year ────────────────────────────────────────────────── */
  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ── Scroll Spy ──────────────────────────────────────────── */
  const SECTIONS = ['hero', 'projects', 'experience', 'skills', 'certifications', 'connect'];

  const navItems   = document.querySelectorAll('.nav-item[data-section]');
  const sysBtns    = document.querySelectorAll('.sys-btn[data-sys-section]');

  function setActive(id) {
    navItems.forEach(el => {
      el.classList.toggle('active', el.dataset.section === id);
    });
    sysBtns.forEach(el => {
      el.classList.toggle('active', el.dataset.sysSection === id);
    });
  }

  if ('IntersectionObserver' in window) {
    const spyObs = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) setActive(e.target.id); });
    }, { rootMargin: '-30% 0px -60% 0px', threshold: 0 });

    SECTIONS.forEach(id => {
      const el = document.getElementById(id);
      if (el) spyObs.observe(el);
    });
  }

  /* ── Scroll Reveal ───────────────────────────────────────── */
  const revealEls = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window && revealEls.length) {
    const revealObs = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('visible');
          revealObs.unobserve(e.target);
        }
      });
    }, { threshold: 0.08 });

    revealEls.forEach(el => revealObs.observe(el));
  }

  /* ── Counter Animation ───────────────────────────────────── */
  function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }

  function animateCounter(el, target, duration, prefix, suffix) {
    const start = performance.now();
    function tick(now) {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      const val = Math.round(easeOutCubic(progress) * target);
      el.textContent = (prefix || '') + val + (suffix || '');
      if (progress < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  /* Hero stat counters — trigger once when hero is visible */
  const heroStats = document.querySelectorAll('.stat-val[data-count]');
  if (heroStats.length) {
    let heroFired = false;
    const heroObs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !heroFired) {
        heroFired = true;
        heroStats.forEach((el, i) => {
          const target = parseInt(el.dataset.count, 10);
          const suffix = el.dataset.suffix || '';
          setTimeout(() => animateCounter(el, target, 1400, '', suffix), i * 120);
        });
      }
    }, { threshold: 0.3 });
    const heroSection = document.getElementById('hero');
    if (heroSection) heroObs.observe(heroSection);
  }

  /* Right-panel metric counters */
  const panelCounters = document.querySelectorAll('.counter[data-target]');
  if (panelCounters.length) {
    let panelFired = false;
    const panelObs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && !panelFired) {
        panelFired = true;
        panelCounters.forEach((el, i) => {
          const target = parseInt(el.dataset.target, 10);
          const suffix = el.dataset.suffix || '';
          setTimeout(() => animateCounter(el, target, 1600, '', suffix), 400 + i * 200);
        });
      }
    }, { threshold: 0.2 });
    const rpBody = document.getElementById('rpBody');
    if (rpBody) panelObs.observe(rpBody);
    else {
      const sidebar = document.querySelector('.sidebar-right');
      if (sidebar) panelObs.observe(sidebar);
    }
  }

  /* ── Right Panel Collapse ────────────────────────────────── */
  const rpToggle = document.getElementById('rpCollapse');
  const rpBody   = document.getElementById('rpBody');
  if (rpToggle && rpBody) {
    rpToggle.addEventListener('click', () => {
      const collapsed = rpBody.classList.toggle('rp-collapsed');
      rpToggle.setAttribute('aria-expanded', String(!collapsed));
    });
  }

  /* ── Hero Node Canvas ────────────────────────────────────── */
  const nodeCanvas = document.getElementById('nodeCanvas');
  if (nodeCanvas) {
    const ctx = nodeCanvas.getContext('2d');

    /* Nodes: label, x/y as relative 0-1 coords, connections to indices */
    const NODE_DEFS = [
      { label: 'SOFTWARE',   cx: 0.50, cy: 0.50, r: 22, center: true }, // 0 — center
      { label: 'HARDWARE',   cx: 0.18, cy: 0.20, r: 14 }, // 1
      { label: 'DATA',       cx: 0.82, cy: 0.18, r: 14 }, // 2
      { label: 'DEVOPS',     cx: 0.88, cy: 0.55, r: 14 }, // 3
      { label: 'LEADERSHIP', cx: 0.70, cy: 0.88, r: 14 }, // 4
      { label: 'CAD / 3D',   cx: 0.22, cy: 0.85, r: 14 }, // 5
      { label: 'SYSTEMS',    cx: 0.12, cy: 0.52, r: 14 }, // 6
    ];
    const EDGES = [
      [0,1],[0,2],[0,3],[0,4],[0,5],[0,6],
      [1,6],[2,3],[3,4],[4,5],[5,6],[1,2],
    ];

    let nodes = [];
    let W = 0, H = 0;
    let raf = null;
    let animStartTime = null;
    let animating = true;
    const ANIM_DURATION = 1800; // ms for initial spring-in

    function resize() {
      const rect = nodeCanvas.getBoundingClientRect();
      const dpr  = window.devicePixelRatio || 1;
      W = rect.width;
      H = rect.height;
      nodeCanvas.width  = W * dpr;
      nodeCanvas.height = H * dpr;
      ctx.scale(dpr, dpr);
      initNodes();
    }

    function initNodes() {
      nodes = NODE_DEFS.map(d => ({
        ...d,
        x:   d.cx * W,
        y:   d.cy * H,
        tx:  d.cx * W,  // target x
        ty:  d.cy * H,  // target y
        sx:  W * 0.5,   // spring-in from center
        sy:  H * 0.5,
        vx:  0,
        vy:  0,
      }));
    }

    function getColors() {
      const cs = getComputedStyle(document.documentElement);
      return {
        green:     cs.getPropertyValue('--green').trim()      || '#2E5E3E',
        greenL:    cs.getPropertyValue('--green-light').trim()|| '#4A8A62',
        greenP:    cs.getPropertyValue('--green-pale').trim() || '#C6D9CC',
        ink:       cs.getPropertyValue('--ink').trim()        || '#141210',
        ink2:      cs.getPropertyValue('--ink-2').trim()      || '#5C5850',
        bg2:       cs.getPropertyValue('--bg-2').trim()       || '#DAD5CB',
        rule:      cs.getPropertyValue('--rule').trim()       || '#C2BCB2',
      };
    }

    function draw(timestamp) {
      if (!animStartTime) animStartTime = timestamp;
      const elapsed  = timestamp - animStartTime;
      const progress = Math.min(elapsed / ANIM_DURATION, 1);
      const ease     = easeOutCubic(progress);

      ctx.clearRect(0, 0, W, H);
      const c = getColors();

      /* Interpolate nodes from center to target */
      const posNodes = nodes.map(n => ({
        ...n,
        px: n.sx + (n.tx - n.sx) * ease,
        py: n.sy + (n.ty - n.sy) * ease,
      }));

      const alpha = ease;

      /* Draw edges */
      EDGES.forEach(([a, b]) => {
        const na = posNodes[a];
        const nb = posNodes[b];
        ctx.save();
        ctx.globalAlpha = alpha * 0.35;
        ctx.strokeStyle = c.green;
        ctx.lineWidth   = 1;
        ctx.setLineDash([3, 5]);
        ctx.beginPath();
        ctx.moveTo(na.px, na.py);
        ctx.lineTo(nb.px, nb.py);
        ctx.stroke();
        ctx.restore();
      });

      /* Draw nodes */
      posNodes.forEach((n, i) => {
        ctx.save();
        ctx.globalAlpha = alpha;

        if (n.center) {
          /* Center node — filled green circle */
          ctx.beginPath();
          ctx.arc(n.px, n.py, n.r, 0, Math.PI * 2);
          ctx.fillStyle = c.green;
          ctx.fill();

          ctx.font = `600 9px 'IBM Plex Mono', monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = c.bg2;
          ctx.fillText('BARGAS', n.px, n.py);
        } else {
          /* Outer nodes — ring */
          ctx.beginPath();
          ctx.arc(n.px, n.py, n.r, 0, Math.PI * 2);
          ctx.strokeStyle = c.green;
          ctx.lineWidth   = 1.5;
          ctx.fillStyle   = c.bg2;
          ctx.fill();
          ctx.stroke();

          /* Label above node */
          ctx.font = `500 8px 'IBM Plex Mono', monospace`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillStyle = c.ink2;
          ctx.fillText(n.label, n.px, n.py - n.r - 4);

          /* Node index dot */
          ctx.beginPath();
          ctx.arc(n.px, n.py, 3, 0, Math.PI * 2);
          ctx.fillStyle = c.greenL;
          ctx.fill();
        }

        ctx.restore();
      });

      /* Breathing pulse on center node after animation */
      if (progress >= 1) {
        animating = false;
        const t   = (Date.now() % 2000) / 2000;
        const cn  = posNodes[0];
        const pr  = cn.r + Math.sin(t * Math.PI * 2) * 3 + 3;
        ctx.save();
        ctx.beginPath();
        ctx.arc(cn.px, cn.py, pr, 0, Math.PI * 2);
        ctx.strokeStyle = c.greenL;
        ctx.lineWidth   = 0.8;
        ctx.globalAlpha = 0.3 + Math.sin(t * Math.PI * 2) * 0.2;
        ctx.stroke();
        ctx.restore();
      }

      raf = requestAnimationFrame(draw);
    }

    /* Kick off once canvas enters viewport */
    const canvasObs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) {
        canvasObs.disconnect();
        resize();
        window.addEventListener('resize', resize);
        raf = requestAnimationFrame(draw);
      }
    }, { threshold: 0.1 });
    canvasObs.observe(nodeCanvas);
  }

  /* ── Sparkline Canvas ────────────────────────────────────── */
  const sparkCanvas = document.getElementById('sparkline');
  if (sparkCanvas) {
    const sctx = sparkCanvas.getContext('2d');
    const DATA  = [0, 1, 1, 3, 4, 5, 6, 7, 9];

    function drawSparkline() {
      const dpr = window.devicePixelRatio || 1;
      const W   = sparkCanvas.clientWidth;
      const H   = sparkCanvas.clientHeight;
      sparkCanvas.width  = W * dpr;
      sparkCanvas.height = H * dpr;
      sctx.scale(dpr, dpr);

      const cs  = getComputedStyle(document.documentElement);
      const green   = cs.getPropertyValue('--green').trim() || '#2E5E3E';
      const greenP  = cs.getPropertyValue('--green-pale').trim() || '#C6D9CC';

      const pad  = { t: 4, r: 4, b: 4, l: 4 };
      const iW   = W - pad.l - pad.r;
      const iH   = H - pad.t - pad.b;
      const max  = Math.max(...DATA);
      const min  = 0;
      const xStep = iW / (DATA.length - 1);

      const pts = DATA.map((v, i) => ({
        x: pad.l + i * xStep,
        y: pad.t + iH - ((v - min) / (max - min)) * iH,
      }));

      /* Fill */
      sctx.beginPath();
      sctx.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach(p => sctx.lineTo(p.x, p.y));
      sctx.lineTo(pts[pts.length - 1].x, pad.t + iH);
      sctx.lineTo(pts[0].x, pad.t + iH);
      sctx.closePath();
      const grad = sctx.createLinearGradient(0, pad.t, 0, pad.t + iH);
      grad.addColorStop(0,   green + 'AA');
      grad.addColorStop(1,   green + '00');
      sctx.fillStyle = grad;
      sctx.fill();

      /* Line */
      sctx.beginPath();
      sctx.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach(p => sctx.lineTo(p.x, p.y));
      sctx.strokeStyle = green;
      sctx.lineWidth   = 1.5;
      sctx.lineJoin    = 'round';
      sctx.stroke();

      /* Endpoint dot */
      const last = pts[pts.length - 1];
      sctx.beginPath();
      sctx.arc(last.x, last.y, 3.5, 0, Math.PI * 2);
      sctx.fillStyle = green;
      sctx.fill();
      sctx.beginPath();
      sctx.arc(last.x, last.y, 5.5, 0, Math.PI * 2);
      sctx.strokeStyle = green;
      sctx.lineWidth = 1;
      sctx.globalAlpha = 0.35;
      sctx.stroke();
      sctx.globalAlpha = 1;
    }

    /* Draw after a tick to ensure layout is done */
    const spObs = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting) { drawSparkline(); spObs.disconnect(); }
    }, { threshold: 0.1 });
    spObs.observe(sparkCanvas);

    window.addEventListener('resize', drawSparkline);
  }

  /* ── Dark Mode Toggle ────────────────────────────────────── */
  const themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    const root    = document.documentElement;
    const PREF_KEY = 'portfolio-theme';

    function applyTheme(theme) {
      root.setAttribute('data-theme', theme);
      themeToggle.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      try { localStorage.setItem(PREF_KEY, theme); } catch (_) {}
    }

    /* Load saved preference */
    try {
      const saved = localStorage.getItem(PREF_KEY);
      if (saved) applyTheme(saved);
    } catch (_) {}

    themeToggle.addEventListener('click', () => {
      const current = root.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  }

  /* ── Smooth Scroll for all anchor links ──────────────────── */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', e => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  /* ── Stagger reveal children with delay ─────────────────── */
  document.querySelectorAll('.stagger-children').forEach(parent => {
    Array.from(parent.children).forEach((child, i) => {
      child.style.transitionDelay = `${i * 60}ms`;
    });
  });

})();
