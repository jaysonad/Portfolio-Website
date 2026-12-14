document.addEventListener('DOMContentLoaded', () => {

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const mouse = { x: -9999, y: -9999 };

  window.addEventListener('pointermove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
  }, { passive: true });

  // ---------------------------------------------------------
  // Interactive dot grid: dots swell + warm up near the cursor
  // ---------------------------------------------------------
  const canvas = document.getElementById('bg-canvas');
  const ctx = canvas.getContext('2d');
  const GAP = 30;
  const RADIUS = 150;
  let dpr = 1, W = 0, H = 0;

  function resizeCanvas() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (reduceMotion) drawGrid();
  }

  function drawGrid() {
    ctx.clearRect(0, 0, W, H);
    const offset = reduceMotion ? 0 : (window.scrollY * 0.25) % GAP;
    for (let y = -offset; y < H + GAP; y += GAP) {
      for (let x = GAP / 2; x < W; x += GAP) {
        const dx = x - mouse.x;
        const dy = y - mouse.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        let r = 1;
        let px = x, py = y;
        if (dist < RADIUS) {
          const t = 1 - dist / RADIUS;          // 0 far → 1 at cursor
          const ease = t * t;
          r = 1 + ease * 2.2;
          px += (dx / (dist || 1)) * ease * 10;  // nudge away from cursor
          py += (dy / (dist || 1)) * ease * 10;
          // blend blue → tangerine
          const R = Math.round(143 + (255 - 143) * ease);
          const G = Math.round(176 + (138 - 176) * ease);
          const B = Math.round(255 + (61 - 255) * ease);
          ctx.fillStyle = `rgba(${R},${G},${B},${0.18 + ease * 0.6})`;
        } else {
          ctx.fillStyle = 'rgba(143,176,255,0.14)';
        }
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  if (reduceMotion) {
    drawGrid();
  } else {
    (function loop() {
      drawGrid();
      requestAnimationFrame(loop);
    })();
  }

  // ---------------------------------------------------------
  // Split hero name into letters that spring on hover
  // ---------------------------------------------------------
  document.querySelectorAll('[data-split]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    el.setAttribute('aria-label', text);
    [...text].forEach((ch) => {
      const span = document.createElement('span');
      span.className = 'char';
      span.setAttribute('aria-hidden', 'true');
      span.textContent = ch;
      el.appendChild(span);
    });
  });

  const chars = [...document.querySelectorAll('.char')];
  const bounce = (c) => {
    if (reduceMotion || c.classList.contains('bounce')) return;
    c.classList.add('bounce');
    c.addEventListener('animationend', () => c.classList.remove('bounce'), { once: true });
  };
  chars.forEach((c) => c.addEventListener('mouseenter', () => bounce(c)));
  // One little wave on load
  chars.forEach((c, i) => setTimeout(() => bounce(c), 500 + i * 45));

  // ---------------------------------------------------------
  // Magnetic elements (spring physics, so they wobble back)
  // ---------------------------------------------------------
  if (finePointer && !reduceMotion) {
    document.querySelectorAll('.magnetic').forEach((el) => {
      const strength = parseFloat(el.dataset.strength || '0.3');
      const inner = [...el.children];
      const s = { x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0, running: false };

      const step = () => {
        s.vx += (s.tx - s.x) * 0.18;
        s.vy += (s.ty - s.y) * 0.18;
        s.vx *= 0.72;
        s.vy *= 0.72;
        s.x += s.vx;
        s.y += s.vy;
        el.style.translate = `${s.x}px ${s.y}px`;
        inner.forEach((child) => { child.style.translate = `${s.x * 0.35}px ${s.y * 0.35}px`; });
        const settled = Math.abs(s.tx - s.x) < 0.05 && Math.abs(s.ty - s.y) < 0.05 && Math.abs(s.vx) < 0.05;
        if (settled) {
          s.running = false;
          return;
        }
        requestAnimationFrame(step);
      };
      const kick = () => {
        if (!s.running) { s.running = true; requestAnimationFrame(step); }
      };

      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        s.tx = (e.clientX - (r.left + r.width / 2)) * strength;
        s.ty = (e.clientY - (r.top + r.height / 2)) * strength;
        kick();
      });
      el.addEventListener('pointerleave', () => { s.tx = 0; s.ty = 0; kick(); });
    });
  }

  // Button fill grows from where the cursor enters
  document.querySelectorAll('.btn').forEach((btn) => {
    btn.addEventListener('pointerenter', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
      btn.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
    btn.addEventListener('pointerleave', (e) => {
      const r = btn.getBoundingClientRect();
      btn.style.setProperty('--mx', `${e.clientX - r.left}px`);
      btn.style.setProperty('--my', `${e.clientY - r.top}px`);
    });
  });

  // ---------------------------------------------------------
  // Cursor ring
  // ---------------------------------------------------------
  const ring = document.getElementById('cursor-ring');
  const ringLabel = document.getElementById('cursor-label');
  if (finePointer && ring) {
    document.documentElement.classList.add('ring-cursor');
    const pos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    (function follow() {
      const k = reduceMotion ? 1 : 0.45;   // snappy: it's the only pointer now
      pos.x += (mouse.x - pos.x) * k;
      pos.y += (mouse.y - pos.y) * k;
      ring.style.translate = `${pos.x}px ${pos.y}px`;
      requestAnimationFrame(follow);
    })();

    document.addEventListener('pointerover', (e) => {
      ring.classList.add('visible');
      const labelled = e.target.closest('[data-cursor]');
      const interactive = e.target.closest('a, button, input, textarea, .terminal-header');
      ring.classList.toggle('labelled', !!labelled);
      ring.classList.toggle('hovering', !labelled && !!interactive);
      if (labelled) ringLabel.textContent = labelled.dataset.cursor;
    });
    document.addEventListener('pointermove', () => ring.classList.add('visible'), { passive: true });
    document.documentElement.addEventListener('mouseleave', () => ring.classList.remove('visible'));
    document.addEventListener('pointerdown', () => ring.classList.add('pressed'));
    document.addEventListener('pointerup', () => ring.classList.remove('pressed'));
  }

  // ---------------------------------------------------------
  // 3D tilt + spotlight on cards
  // ---------------------------------------------------------
  document.querySelectorAll('.tilt').forEach((card) => {
    const glow = document.createElement('div');
    glow.className = 'spotlight';
    card.appendChild(glow);
    if (!finePointer || reduceMotion) return;
    const max = parseFloat(card.dataset.tilt || '6');

    card.addEventListener('pointermove', (e) => {
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.classList.add('tilting');
      card.style.setProperty('--ry', `${(px - 0.5) * max * 2}deg`);
      card.style.setProperty('--rx', `${(0.5 - py) * max * 2}deg`);
      card.style.setProperty('--sx', `${px * 100}%`);
      card.style.setProperty('--sy', `${py * 100}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('tilting');
      card.style.setProperty('--rx', '0deg');
      card.style.setProperty('--ry', '0deg');
    });
  });

  // ---------------------------------------------------------
  // Scroll reveal (staggered inside each section)
  // ---------------------------------------------------------
  const reveals = document.querySelectorAll('.reveal');
  if (reduceMotion || !('IntersectionObserver' in window)) {
    reveals.forEach((el) => el.classList.remove('reveal'));
  } else {
    const groups = new Map();
    reveals.forEach((el) => {
      const parent = el.closest('section') || document.body;
      const i = groups.get(parent) || 0;
      groups.set(parent, i + 1);
      el.style.setProperty('--d', `${Math.min(i, 6) * 0.08}s`);
    });
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        el.classList.add('in');
        io.unobserve(el);
        // Hand the element back to its normal transitions once it has landed
        setTimeout(() => {
          el.classList.remove('reveal', 'in');
          el.style.removeProperty('--d');
        }, 1500);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach((el) => io.observe(el));
  }

  // ---------------------------------------------------------
  // Navbar: shrink on scroll, sliding pill, progress bar
  // ---------------------------------------------------------
  const navbar = document.getElementById('navbar');
  const progress = document.getElementById('scroll-progress');
  const pill = document.getElementById('nav-pill');
  const links = [...document.querySelectorAll('.nav-link')];
  const sections = links.map((l) => document.querySelector(l.getAttribute('href')));
  let activeLink = null;

  const movePill = (link) => {
    if (!link) { pill.style.opacity = '0'; return; }
    pill.style.left = `${link.parentElement.offsetLeft}px`;
    pill.style.width = `${link.parentElement.offsetWidth}px`;
    pill.style.opacity = '1';
  };

  const onScroll = () => {
    const y = window.scrollY;
    navbar.classList.toggle('scrolled', y > 30);
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? y / max : 0})`;

    let current = null;
    sections.forEach((sec, i) => {
      if (sec && sec.getBoundingClientRect().top < window.innerHeight * 0.4) current = links[i];
    });
    if (current !== activeLink) {
      links.forEach((l) => l.classList.toggle('active', l === current));
      activeLink = current;
      movePill(activeLink);
    }
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', () => movePill(activeLink));
  onScroll();

  links.forEach((l) => l.addEventListener('mouseenter', () => movePill(l)));
  document.getElementById('nav-links').addEventListener('mouseleave', () => movePill(activeLink));

  // ---------------------------------------------------------
  // Terminal: commands, history, and drag-to-move
  // ---------------------------------------------------------
  const termInput = document.getElementById('term-input');
  const termBody = document.getElementById('terminal-body');

  // Each output is a list of [text, className] segments, rendered with textContent (no HTML injection)
  const commands = {
    help: [['Available commands: ', ''], ['about, skills, projects, yt, whoami, contact, github, date, sudo, clear', 'term-success']],
    about: [['Information Technology at Ontario Tech University (2023-2027, 3.62 GPA). Durham College IT, 2023-2025 (4.7 GPA).', '']],
    skills: [['Network Sec, ARP/DHCP Snooping, Cisco VPNs, Linux/Windows Systems, Python, VMware/Hyper-V, AWS.', '']],
    projects: [['1. YT Converter (MP3/MP4)  2. TextToSpeech App  3. Late Scratch (NBA odds)  4. Dynamic Web Platform', '']],
    yt: [['YT Converter → ', 'term-accent'], ['C# API + Next.js, now an Electron desktop app. yt-dlp + ffmpeg bundled, links locked down to an 11-char video ID.', '']],
    whoami: [['jayson: networking, security, and a lot of terminal tabs.', '']],
    contact: [['Scroll down to the form, or find me on LinkedIn. ', ''], ['(jumping there now…)', 'term-accent']],
    github: [['Opening github.com/jaysonad…', 'term-accent']],
    sudo: [['Nice try. ', 'term-error'], ['This incident will be reported. 👀', '']],
  };
  const actions = {
    contact: () => setTimeout(() => document.getElementById('contact').scrollIntoView({ behavior: 'smooth' }), 400),
    github: () => window.open('https://github.com/jaysonad', '_blank', 'noopener'),
  };

  const print = (segments, cls = 'term-out') => {
    const p = document.createElement('p');
    p.className = cls;
    segments.forEach(([text, c]) => {
      const span = document.createElement('span');
      if (c) span.className = c;
      span.textContent = text;
      p.appendChild(span);
    });
    termBody.appendChild(p);
  };

  const history = [];
  let histIdx = 0;

  if (termInput) {
    termInput.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && history.length) {
        e.preventDefault();
        histIdx = Math.max(0, histIdx - 1);
        termInput.value = history[histIdx];
        return;
      }
      if (e.key === 'ArrowDown' && history.length) {
        e.preventDefault();
        histIdx = Math.min(history.length, histIdx + 1);
        termInput.value = history[histIdx] || '';
        return;
      }
      if (e.key !== 'Enter') return;

      const raw = termInput.value.trim();
      const cmd = raw.toLowerCase().split(/\s+/)[0] || '';
      if (raw) { history.push(raw); }
      histIdx = history.length;

      print([['user@jayson-ad:~$', 'term-prompt'], [raw, '']], 'term-line');

      if (cmd === 'clear') {
        termBody.textContent = '';
      } else if (cmd === 'date') {
        print([[new Date().toString(), '']]);
      } else if (commands[cmd]) {
        print(commands[cmd]);
        if (actions[cmd]) actions[cmd]();
      } else if (cmd !== '') {
        print([[`Command not found: '${raw}'. Type 'help' for options.`, 'term-error']]);
      }

      termInput.value = '';
      termBody.scrollTop = termBody.scrollHeight;
    });
  }

  // Drag the terminal window around; double-click the title bar to send it home
  const term = document.getElementById('terminal');
  const handle = document.getElementById('terminal-handle');
  if (term && handle) {
    let start = null;
    const offset = { x: 0, y: 0 };

    handle.addEventListener('pointerdown', (e) => {
      start = { x: e.clientX - offset.x, y: e.clientY - offset.y };
      handle.setPointerCapture(e.pointerId);
      term.classList.remove('snap');
      term.classList.add('dragging');
    });
    handle.addEventListener('pointermove', (e) => {
      if (!start) return;
      offset.x = e.clientX - start.x;
      offset.y = e.clientY - start.y;
      term.style.transform = `translate(${offset.x}px, ${offset.y}px) rotate(${Math.max(-4, Math.min(4, e.movementX * 0.4))}deg)`;
    });
    const end = () => {
      if (!start) return;
      start = null;
      term.classList.remove('dragging');
      term.classList.add('snap');
      term.style.transform = `translate(${offset.x}px, ${offset.y}px)`;
    };
    handle.addEventListener('pointerup', end);
    handle.addEventListener('pointercancel', end);
    handle.addEventListener('dblclick', () => {
      offset.x = 0;
      offset.y = 0;
      term.classList.add('snap');
      term.style.transform = '';
    });
  }

  // ---------------------------------------------------------
  // Contact form toast
  // ---------------------------------------------------------
  const toast = document.getElementById('toast');
  let toastTimer;
  const showToast = (msg) => {
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3500);
  };

  const contactForm = document.getElementById('contact-form');
  if (contactForm) {
    contactForm.addEventListener('submit', (e) => {
      e.preventDefault();
      showToast('Thanks for reaching out! Your message has been sent successfully. 🙌');
      contactForm.reset();
    });
  }

});
