// Cenas animadas de fundo — Laboratório, Bastidores e Percurso (2026-10-21).
//
// Cada elemento com data-scene="…" recebe um <canvas aria-hidden> atrás do conteúdo. As cenas só rodam
// enquanto estão na tela e com a aba visível; com prefers-reduced-motion mostram um único quadro estático;
// Documentação mantém as cenas dos projetos; Editorial mantém a leitura estática.
//
//   supernova  Tradução      estrela que colapsa, explode e deixa um remanescente
//   spacetime  Reflexão      grade do espaço-tempo curvada por duas massas + relógio que anda para trás
//                            + paradoxo de Andrômeda (dois pedestres, dois “agoras”)
//   network    Arquitetura   “segundo cérebro”: rede de notas ligadas, com ondas de ativação
//   matrix     Documentação  chuva de glifos, com o fluxo de publicação caindo de vez em quando
//   synapses   Bastidores    neurônios, sinapses e espelhamento entre duas mentes (teoria da mente)
//   flipbook   Método        páginas folheadas: sketch → wireframe → app de astrofísica gamificada
//   clockwork  Arquitetura   relógio desmontado (peça do cartão)
//   collider   Laboratório   colisor de neutrinos
//   cosmos     Contato       céu profundo: estrelas, nebulosas, planetas, asteroides, cometas e estrelas cadentes
//   zoom       Percurso      a equação de Dirac: da tinta no papel ao átomo, aos quarks e ao mar de Dirac
//   rhea       Laboratório   RHEA: fontes → catálogo de lâmpadas → pasta dedicada, com o portão MCP
//                            (RHEA e Praxis levam ainda a radiação cósmica de fundo e palavras que se condensam
//                            de subpartículas até o estado sólido pleno e voltam a se dissolver)
//   praxis     Laboratório   Praxis: vagas lidas e rascunhadas; o envio só responde a uma pessoa
//
// Orçamento de desenho (o que mantém as cenas vivas sem sobrecarregar a página):
//   - hospedeiros muito mais altos que a tela (a seção inteira do Laboratório) pintam só uma janela de
//     canvas em volta da viewport, reposicionada com transform; o resto nunca é rasterizado;
//   - a posição dos hospedeiros fica em cache (nenhuma cena lê layout dentro de draw());
//   - um regulador cai para 30 quadros por segundo quando o aparelho está sofrendo ou a gaveta do menu
//     está aberta, e volta a 60 sozinho; as cenas são medidas em tempo, então a velocidade não muda.
//
(() => {
  'use strict';

  const root = document.documentElement;
  const TAU = Math.PI * 2;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const contrast = window.matchMedia('(prefers-contrast: more), (forced-colors: active)');
  let reduce = motion.matches;

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
  }

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const rngFrom = (seed) => {
    let s = seed >>> 0;
    return () => {
      s += 0x6d2b79f5;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const glow = (ctx, x, y, r, col, a) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `${col}${a})`);
    g.addColorStop(1, `${col}0)`);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, TAU);
    ctx.fill();
  };
  // Esmaece o lado do texto (as cenas ficam atrás de colunas de leitura).
  const veil = (c, until, a) => {
    const { ctx, w, h } = c;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    if (w < 720) ctx.fillStyle = `rgba(0,0,0,${a * 0.8})`;
    else {
      const g = ctx.createLinearGradient(0, 0, w * until, 0);
      g.addColorStop(0, `rgba(0,0,0,${a})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
    }
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  };

  // ======================================================================================================
  // Tradução — supernova
  // ======================================================================================================
  const supernova = {
    init(c) {
      const r = rngFrom(11);
      const { w, h, st } = c;
      st.stars = Array.from({ length: Math.round((w * h) / 5200) }, () => ({ x: r() * w, y: r() * h, s: r() * 1.3 + 0.3, p: r() * TAU, f: r() * 1.6 + 0.4 }));
      st.ej = Array.from({ length: 240 }, () => ({ a: r() * TAU, k: 0.35 + r() * 0.65, s: r() * 1.8 + 0.6, hue: [22, 32, 190, 320, 48][(r() * 5) | 0], j: r() }));
      st.fil = Array.from({ length: 10 }, () => ({ a: r() * TAU, span: 0.25 + r() * 0.5, k: 0.6 + r() * 0.4, hue: [18, 200, 330][(r() * 3) | 0] }));
    },
    still: 9.5,
    draw(c, t) {
      const { ctx, w, h, st } = c;
      const narrow = w < 720;
      const cx = w * 0.5;
      const cy = narrow ? h * 0.7 : h * 0.5;
      const tt = t % 20;
      const maxR = Math.hypot(Math.max(cx, w - cx), Math.max(cy, h - cy));
      const s = tt - 6.3; // segundos desde a explosão
      const dim = s > 0 ? 1 - 0.45 * Math.exp(-s / 3) : 1;
      for (const star of st.stars) {
        const a = (0.25 + 0.35 * Math.sin(t * star.f + star.p)) * dim;
        ctx.fillStyle = `rgba(255,244,226,${a})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.s, 0, TAU);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';

      if (tt < 6.3) {
        // progenitora: incha, esquenta (laranja → branco-azulado) e colapsa
        const p = tt / 6;
        const collapse = tt > 5.6 ? clamp((tt - 5.6) / 0.7, 0, 1) : 0;
        const pulse = 1 + 0.08 * Math.sin(t * (2 + p * 6));
        const rr = (4 + p * 9) * (1 - collapse) * pulse;
        const hue = lerp(24, 205, p);
        glow(ctx, cx, cy, rr * (7 + p * 8) + 6, `hsla(${hue},100%,${60 + p * 25}%,`, 0.5 + 0.4 * p);
        ctx.fillStyle = `rgba(255,255,255,${0.7 + 0.3 * p})`;
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(rr * 0.5, 0.6), 0, TAU);
        ctx.fill();
      } else {
        const e = s / 1.7;
        if (e < 1) glow(ctx, cx, cy, maxR * (0.25 + 0.75 * e), 'rgba(255,238,214,', 0.34 * smooth(0, 0.12, e) * (1 - e) * (1 - e));
        const fade = clamp(1 - s / 12.5, 0, 1);
        const R1 = maxR * 0.66 * (1 - Math.exp(-s / 3.4));
        if (fade > 0) {
          const lobes = [[0.4, 24], [1.9, 190], [3.3, 320], [4.7, 40]];
          for (const [a, hue] of lobes) {
            glow(ctx, cx + Math.cos(a) * R1 * 0.35, cy + Math.sin(a) * R1 * 0.35, R1 * 0.75 + 4, `hsla(${hue},95%,58%,`, 0.26 * fade * smooth(0, 1.5, s));
          }
          ctx.lineWidth = 1.5 + (1 - fade) * 5;
          ctx.strokeStyle = `rgba(255,225,190,${0.55 * fade})`;
          ctx.beginPath(); ctx.arc(cx, cy, Math.max(R1, 0.1), 0, TAU); ctx.stroke();
          ctx.lineWidth = 1;
          ctx.strokeStyle = `rgba(130,220,255,${0.3 * fade})`;
          ctx.beginPath(); ctx.arc(cx, cy, Math.max(R1 * 0.78, 0.1), 0, TAU); ctx.stroke();
          for (const f of st.fil) {
            ctx.strokeStyle = `hsla(${f.hue},100%,70%,${0.35 * fade})`;
            ctx.beginPath(); ctx.arc(cx, cy, Math.max(R1 * f.k, 0.1), f.a, f.a + f.span); ctx.stroke();
          }
          for (const q of st.ej) {
            const d = R1 * (0.15 + 0.85 * q.k) * (1 + 0.1 * q.j);
            ctx.fillStyle = `hsla(${q.hue},100%,70%,${0.8 * fade * (0.4 + 0.6 * q.j)})`;
            ctx.beginPath(); ctx.arc(cx + Math.cos(q.a) * d, cy + Math.sin(q.a) * d, q.s * (1 + 0.6 * fade), 0, TAU); ctx.fill();
          }
        }
        // remanescente: um pulsar discreto
        if (s > 2 && s < 13.7) {
          const k = smooth(2, 4, s) * (1 - smooth(11.5, 13.7, s));
          glow(ctx, cx, cy, 16, 'rgba(160,220,255,', (0.35 + 0.3 * Math.sin(t * 9)) * k);
        }
      }
      ctx.globalCompositeOperation = 'source-over';
      veil(c, 0.4, 0.32);
    },
  };

  // ======================================================================================================
  // Reflexão — espaço-tempo, relógio ao contrário e paradoxo de Andrômeda
  // ======================================================================================================
  const spacetime = {
    still: 4,
    init() {},
    draw(c, t) {
      const { ctx, w, h } = c;
      const narrow = w < 720;
      const cx = narrow ? w * 0.5 : w * 0.56;
      const cy = h * 0.5;
      const m = Math.min(w, h);
      const sig = m * 0.27;
      const orb = m * 0.17;
      const ang = t * 0.5;
      const masses = [
        { x: cx + Math.cos(ang) * orb, y: cy + Math.sin(ang) * orb * 0.8, k: 0.78 },
        { x: cx - Math.cos(ang) * orb * 0.9, y: cy - Math.sin(ang) * orb * 0.72, k: 0.6 },
      ];
      const warp = (x, y) => {
        let dx = 0;
        let dy = 0;
        for (const q of masses) {
          const ux = q.x - x;
          const uy = q.y - y;
          const e = Math.exp(-(ux * ux + uy * uy) / (2 * sig * sig));
          dx += ux * e * q.k;
          dy += uy * e * q.k;
        }
        return [x + dx, y + dy];
      };
      const step = Math.max(34, Math.round(w / 32));
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = 'rgba(196,188,255,0.45)';
      ctx.beginPath();
      for (let gy = -step; gy <= h + step; gy += step) {
        for (let x = -step; x <= w + step; x += 10) {
          const [px, py] = warp(x, gy);
          if (x === -step) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      }
      for (let gx = -step; gx <= w + step; gx += step) {
        for (let y = -step; y <= h + step; y += 10) {
          const [px, py] = warp(gx, y);
          if (y === -step) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
      }
      ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      // poços de gravidade: a grade brilha onde o espaço se dobra
      for (const q of masses) glow(ctx, q.x, q.y, sig * 1.5, q === masses[0] ? 'rgba(255,120,200,' : 'rgba(120,200,255,', 0.3);
      // anéis que encolhem: o tempo andando para trás
      for (let k = 0; k < 6; k += 1) {
        const ph = (t * 0.2 + k / 6) % 1;
        const r = orb * 0.8 + (1 - ph) * m * 0.5;
        ctx.strokeStyle = `rgba(243,216,255,${0.7 * Math.sin(ph * Math.PI)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
      }
      // relógio
      const R = m * 0.27;
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'rgba(250,232,255,0.5)';
      ctx.beginPath(); ctx.arc(cx, cy, R, 0, TAU); ctx.stroke();
      for (let i = 0; i < 60; i += 1) {
        const a = (i / 60) * TAU;
        const l = i % 5 === 0 ? 0.13 : 0.05;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * R * (1 - l), cy + Math.sin(a) * R * (1 - l));
        ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        ctx.stroke();
      }
      const hand = (a, len, wd, al) => {
        ctx.strokeStyle = `rgba(250,232,255,${al})`;
        ctx.lineWidth = wd;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * R * len, cy + Math.sin(a) * R * len); ctx.stroke();
      };
      hand(-t * 0.5 - Math.PI / 2, 0.85, 3, 0.75);
      hand(-t * 0.04 - Math.PI / 2, 0.55, 4, 0.75);
      hand(-t * 3 - Math.PI / 2, 0.92, 1.4, 0.6);
      // massas (com rastro orbital)
      for (let k = 1; k <= 14; k += 1) {
        const a2 = ang - k * 0.09;
        const al = 0.4 * (1 - k / 15);
        glow(ctx, cx + Math.cos(a2) * orb, cy + Math.sin(a2) * orb * 0.8, 14, 'rgba(255,154,213,', al);
        glow(ctx, cx - Math.cos(a2) * orb * 0.9, cy - Math.sin(a2) * orb * 0.72, 12, 'rgba(154,215,255,', al);
      }
      glow(ctx, masses[0].x, masses[0].y, 64, 'rgba(255,154,213,', 0.9);
      glow(ctx, masses[1].x, masses[1].y, 54, 'rgba(154,215,255,', 0.85);
      ctx.fillStyle = 'rgba(255,255,255,0.95)';
      for (const q of masses) { ctx.beginPath(); ctx.arc(q.x, q.y, 5, 0, TAU); ctx.fill(); }

      // paradoxo de Andrômeda: dois pedestres, dois “agoras” sobre a mesma galáxia
      const gx = narrow ? w * 0.82 : w * 0.9;
      const gy = h * 0.16;
      for (let i = 0; i < 5; i += 1) {
        ctx.fillStyle = `hsla(280,80%,82%,${0.1 + 0.05 * i})`;
        ctx.beginPath(); ctx.ellipse(gx, gy, 62 - i * 9, 19 - i * 2.6, 0.5, 0, TAU); ctx.fill();
      }
      glow(ctx, gx, gy, 28, 'rgba(255,240,255,', 0.8);
      ctx.strokeStyle = 'rgba(200,190,255,0.28)';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(gx, h * 0.04); ctx.lineTo(gx, h * 0.96); ctx.stroke();
      const wy = h * 0.88;
      const sx = Math.sin(t * 0.5);
      const vx = Math.cos(t * 0.5);
      const walkers = [
        { x: w * 0.3 + sx * w * 0.07, y: wy, v: vx, col: '255,217,160' },
        { x: w * 0.3 - sx * w * 0.07, y: wy - 16, v: -vx, col: '160,217,255' },
      ];
      ctx.setLineDash([3, 6]);
      for (const p of walkers) {
        const a = -0.62 + p.v * 0.25;
        const yHit = clamp(p.y + (gx - p.x) * Math.tan(a), h * 0.04, h * 0.96);
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = `rgba(${p.col},0.6)`;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(gx, yHit); ctx.stroke();
        glow(ctx, gx, yHit, 14, `rgba(${p.col},`, 0.9);
      }
      ctx.setLineDash([]);
      for (const p of walkers) {
        glow(ctx, p.x, p.y, 16, `rgba(${p.col},`, 0.6);
        ctx.fillStyle = `rgba(${p.col},1)`;
        ctx.beginPath(); ctx.arc(p.x, p.y, 4.5, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      veil(c, 0.4, 0.3);
    },
  };

  // ======================================================================================================
  // Arquitetura — segundo cérebro: rede de notas ligadas
  // ======================================================================================================
  const NODE_LABELS = ['Ensaios', 'Notas', 'Leituras', 'Assunto', 'Série', 'Idioma', 'Citação', 'Obra', 'Tese', 'Fonte', 'Metadados', 'Slug'];
  const ARCHITECTURE_EN = {
    Ensaios: 'Essays', Notas: 'Notes', Leituras: 'Readings', Assunto: 'Topic',
    Série: 'Series', Idioma: 'Language', Citação: 'Citation', Obra: 'Work',
    Tese: 'Thesis', Fonte: 'Source', Metadados: 'Metadata', Taxonomia: 'Taxonomy',
  };
  const architectureLabel = (label) => root.lang === 'en' ? ARCHITECTURE_EN[label] ?? label : label;
  const NODE_COLORS = ['184,216,232', '232,210,154', '205,191,240', '191,224,184', '242,179,179'];
  const network = {
    still: 6,
    init(c) {
      const r = rngFrom(23);
      const { w, h, st } = c;
      // amostragem estratificada: uma nota por célula, sempre cobrindo o cartão inteiro
      const n0 = clamp(Math.round((w * h) / 9000), 36, 90);
      const cols = Math.max(4, Math.round(Math.sqrt(n0 * (w / h))));
      const rows = Math.max(3, Math.round(n0 / cols));
      const n = cols * rows;
      st.nodes = Array.from({ length: n }, (_, i) => ({
        x: w * (0.03 + 0.94 * (((i % cols) + 0.15 + 0.7 * r()) / cols)),
        y: h * (0.05 + 0.9 * ((((i / cols) | 0) + 0.15 + 0.7 * r()) / rows)),
        vx: 0, vy: 0, deg: 0, id: i,
        col: NODE_COLORS[(r() * NODE_COLORS.length) | 0], ph: r() * TAU, flash: -9,
      }));
      const edges = new Set();
      const add = (a, b) => { if (a !== b) edges.add(a < b ? `${a}-${b}` : `${b}-${a}`); };
      st.nodes.forEach((a, i) => {
        const near = st.nodes.map((b, j) => [j, Math.hypot(a.x - b.x, a.y - b.y)]).filter(([j]) => j !== i).sort((p, q) => p[1] - q[1]);
        add(i, near[0][0]);
        add(i, near[1][0]);
      });
      for (let k = 0; k < n / 5; k += 1) add((r() * n) | 0, (r() * n) | 0);
      st.edges = [...edges].map((e) => e.split('-').map(Number));
      st.adj = st.nodes.map(() => []);
      st.edges.forEach(([a, b]) => { st.adj[a].push(b); st.adj[b].push(a); st.nodes[a].deg += 1; st.nodes[b].deg += 1; });
      st.nodes.forEach((nd) => { nd.r = 3 + nd.deg * 1.05; });
      st.hubs = [...st.nodes].sort((a, b) => b.deg - a.deg).slice(0, NODE_LABELS.length);
      st.hubs.forEach((nd, i) => { nd.label = NODE_LABELS[i]; });
      st.fires = [];
      st.nextFire = 0.4;
      st.rest = Math.sqrt((w * h) / n) * 0.9;
    },
    draw(c, t, dt) {
      const { ctx, w, h, st } = c;
      const nodes = st.nodes;
      const d = Math.min(dt || 0.016, 0.04);
      const px = c.pointer.on ? c.pointer.x : null;
      const py = c.pointer.y;
      for (let i = 0; i < nodes.length; i += 1) {
        const a = nodes[i];
        let fx = Math.sin(t * 0.3 + a.ph) * 0.035;
        let fy = Math.cos(t * 0.27 + a.ph) * 0.035;
        for (let j = i + 1; j < nodes.length; j += 1) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy + 40;
          if (d2 < 40000) {
            const f = 160 / d2;
            fx += dx * f * 0.02; fy += dy * f * 0.02; b.vx -= dx * f * 0.02; b.vy -= dy * f * 0.02;
          }
        }
        a.vx += fx; a.vy += fy;
        if (px !== null) {
          const dx = px - a.x;
          const dy = py - a.y;
          const dd = Math.hypot(dx, dy);
          if (dd < 150 && dd > 1) { a.vx += (dx / dd) * 0.03; a.vy += (dy / dd) * 0.03; }
        }
      }
      for (const [ia, ib] of st.edges) {
        const a = nodes[ia];
        const b = nodes[ib];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dd = Math.hypot(dx, dy) || 1;
        const f = (dd - st.rest) * 0.0005;
        a.vx += (dx / dd) * f * dd * 0.02; a.vy += (dy / dd) * f * dd * 0.02;
        b.vx -= (dx / dd) * f * dd * 0.02; b.vy -= (dy / dd) * f * dd * 0.02;
      }
      for (const a of nodes) {
        a.vx *= 0.9; a.vy *= 0.9;
        a.x = clamp(a.x + a.vx * d * 60, 12, w - 12);
        a.y = clamp(a.y + a.vy * d * 60, 12, h - 12);
      }
      // ondas de ativação
      st.nextFire -= d;
      if (st.nextFire <= 0) {
        const src = (Math.random() * nodes.length) | 0;
        const hop = new Map([[src, 0]]);
        const q = [src];
        while (q.length) {
          const u = q.shift();
          if (hop.get(u) >= 4) continue;
          for (const v of st.adj[u]) if (!hop.has(v)) { hop.set(v, hop.get(u) + 1); q.push(v); }
        }
        st.fires.push({ t0: t, hop });
        st.nextFire = 1.2 + Math.random() * 0.8;
      }
      st.fires = st.fires.filter((f) => t - f.t0 < 3.6);
      const HOP = 0.3;

      ctx.lineWidth = 1.3;
      ctx.strokeStyle = 'rgba(244,208,224,0.42)';
      ctx.beginPath();
      for (const [ia, ib] of st.edges) { ctx.moveTo(nodes[ia].x, nodes[ia].y); ctx.lineTo(nodes[ib].x, nodes[ib].y); }
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      for (const f of st.fires) {
        for (const [ia, ib] of st.edges) {
          for (const [from, to] of [[ia, ib], [ib, ia]]) {
            if (!f.hop.has(from) || f.hop.get(from) >= 4) continue;
            const dep = f.t0 + f.hop.get(from) * HOP;
            const u = (t - dep) / HOP;
            if (u < 0 || u > 1) continue;
            const a = nodes[from];
            const b = nodes[to];
            glow(ctx, lerp(a.x, b.x, u), lerp(a.y, b.y, u), 15, 'rgba(255,230,160,', 0.95);
            nodes[to].flash = Math.max(nodes[to].flash, dep + HOP);
          }
        }
        const s0 = nodes[[...f.hop.keys()][0]];
        s0.flash = Math.max(s0.flash, f.t0);
      }
      ctx.globalCompositeOperation = 'source-over';
      for (const a of nodes) {
        const fl = clamp(1 - (t - a.flash) / 0.9, 0, 1);
        if (fl > 0) glow(ctx, a.x, a.y, a.r * 6 + 10, 'rgba(255,236,180,', 0.8 * fl);
        ctx.fillStyle = `rgba(${a.col},${0.9 + 0.1 * fl})`;
        ctx.beginPath(); ctx.arc(a.x, a.y, a.r + fl * 2, 0, TAU); ctx.fill();
      }
      ctx.font = '12px "Portfolio Typewriter", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(250,236,240,0.78)';
      for (const a of st.hubs) ctx.fillText(architectureLabel(a.label), a.x + a.r + 4, a.y + 3);
      if (px !== null) {
        const near = nodes.map((a) => [a, Math.hypot(a.x - px, a.y - py)]).filter(([, dd]) => dd < 170).sort((p, q) => p[1] - q[1]).slice(0, 3);
        ctx.strokeStyle = 'rgba(255,236,180,0.35)';
        for (const [a] of near) { ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(a.x, a.y); ctx.stroke(); }
      }
      veil(c, 0.35, 0.28);
    },
  };

  // ======================================================================================================
  // Documentação — chuva de glifos
  // ======================================================================================================
  const GLYPHS = 'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎ0123456789ABCDEF<>/{}=';
  const WORDS = ['OBSIDIAN', 'GIT', 'ASTRO', 'PAGES', 'DEPLOY', 'RUNBOOK', 'BUILD', 'DOCS', 'COMMIT'];
  const matrix = {
    persistent: true,
    still: 0,
    init(c) {
      const { w, h, st } = c;
      st.cs = 16;
      st.cols = Array.from({ length: Math.ceil(w / st.cs) }, () => ({ y: -Math.random() * (h / st.cs), sp: 0.5 + Math.random() * 0.9, word: null, start: 0 }));
      st.acc = 0;
      c.ctx.font = `${st.cs - 2}px "Portfolio Typewriter", ui-monospace, monospace`;
    },
    draw(c, t, dt) {
      const { ctx, w, h, st } = c;
      st.acc += c.reduced ? 220 / 22 : Math.min(dt || 0.016, 0.1);
      const rows = h / st.cs;
      let guard = 0;
      while (st.acc >= 1 / 22 && guard < 260) {
        st.acc -= 1 / 22;
        guard += 1;
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = 'rgba(0,0,0,0.085)';
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
        ctx.font = `${st.cs - 2}px "Portfolio Typewriter", ui-monospace, monospace`;
        ctx.textBaseline = 'top';
        st.cols.forEach((col, i) => {
          const x = i * st.cs;
          const mul = w < 720 ? 0.32 : 0.22 + 0.78 * smooth(w * 0.18, w * 0.6, x);
          const prev = Math.floor(col.y);
          col.y += col.sp * 0.55;
          const row = Math.floor(col.y);
          if (row === prev) return;
          if (row > rows + 6 + Math.random() * 8) {
            col.y = -Math.random() * 14;
            col.word = Math.random() < 0.16 ? WORDS[(Math.random() * WORDS.length) | 0] : null;
            col.start = Math.floor(col.y);
            return;
          }
          const glyphAt = (r) => (col.word && r - col.start >= 0 && r - col.start < col.word.length ? col.word[r - col.start] : GLYPHS[(Math.random() * GLYPHS.length) | 0]);
          ctx.globalAlpha = mul;
          if (prev >= 0) {
            ctx.clearRect(x, prev * st.cs, st.cs, st.cs);
            ctx.fillStyle = col.word ? '#7dffb0' : '#19d36f';
            ctx.fillText(glyphAt(prev), x, prev * st.cs);
          }
          if (row >= 0) {
            ctx.fillStyle = '#e8fff0';
            ctx.fillText(glyphAt(row), x, row * st.cs);
          }
          ctx.globalAlpha = 1;
        });
      }
    },
  };

  // ======================================================================================================
  // Bastidores — sinapses e teoria da mente
  // ======================================================================================================
  const synapses = {
    still: 6,
    init(c) {
      const r = rngFrom(37);
      const { w, h, st } = c;
      const layer = document.createElement('canvas');
      layer.width = Math.max(1, Math.round(w * c.dpr));
      layer.height = Math.max(1, Math.round(h * c.dpr));
      const lc = layer.getContext('2d');
      lc.setTransform(c.dpr, 0, 0, c.dpr, 0, 0);
      const cols = clamp(Math.round(w / 150), 3, 9);
      const rowsN = clamp(Math.round(h / 150), 3, 8);
      const neurons = [];
      for (let i = 0; i < cols; i += 1) {
        for (let j = 0; j < rowsN; j += 1) {
          neurons.push({ x: ((i + 0.5 + (r() - 0.5) * 0.6) / cols) * w, y: ((j + 0.5 + (r() - 0.5) * 0.6) / rowsN) * h, self: i < cols / 2, flash: -9, i: neurons.length });
        }
      }
      const SELF = '244,176,90';
      const OTHER = '110,214,230';
      // duas “mentes”: um halo dourado à esquerda, um turquesa à direita
      const g1 = lc.createRadialGradient(w * 0.25, h * 0.5, 0, w * 0.25, h * 0.5, w * 0.34);
      g1.addColorStop(0, 'rgba(244,176,90,0.16)'); g1.addColorStop(1, 'rgba(244,176,90,0)');
      lc.fillStyle = g1; lc.fillRect(0, 0, w, h);
      const g2 = lc.createRadialGradient(w * 0.75, h * 0.5, 0, w * 0.75, h * 0.5, w * 0.34);
      g2.addColorStop(0, 'rgba(110,214,230,0.16)'); g2.addColorStop(1, 'rgba(110,214,230,0)');
      lc.fillStyle = g2; lc.fillRect(0, 0, w, h);
      const branch = (x, y, a, len, depth, col) => {
        if (depth === 0) return;
        const a2 = a + (r() - 0.5) * 1.1;
        const x2 = x + Math.cos(a2) * len;
        const y2 = y + Math.sin(a2) * len;
        const cx = x + Math.cos(a + (r() - 0.5)) * len * 0.6;
        const cy = y + Math.sin(a + (r() - 0.5)) * len * 0.6;
        lc.strokeStyle = `rgba(${col},${0.2 + depth * 0.1})`;
        lc.lineWidth = 0.8 + depth * 0.45;
        lc.beginPath(); lc.moveTo(x, y); lc.quadraticCurveTo(cx, cy, x2, y2); lc.stroke();
        branch(x2, y2, a2 - 0.4 - r() * 0.4, len * 0.74, depth - 1, col);
        branch(x2, y2, a2 + 0.4 + r() * 0.4, len * 0.74, depth - 1, col);
      };
      for (const nr of neurons) {
        const col = nr.self ? SELF : OTHER;
        const n = 4 + ((r() * 3) | 0);
        for (let k = 0; k < n; k += 1) branch(nr.x, nr.y, (k / n) * TAU + r(), 34 + r() * 22, 4, col);
        glow(lc, nr.x, nr.y, 26, `rgba(${col},`, 0.35);
        lc.fillStyle = `rgba(${col},0.85)`;
        lc.beginPath(); lc.arc(nr.x, nr.y, 7, 0, TAU); lc.fill();
        lc.strokeStyle = `rgba(${col},0.8)`;
        lc.lineWidth = 1.4;
        lc.beginPath(); lc.arc(nr.x, nr.y, 12, 0, TAU); lc.stroke();
      }
      // axônios
      st.edges = [];
      neurons.forEach((a) => {
        const near = neurons.filter((b) => b !== a).map((b) => [b, Math.hypot(a.x - b.x, a.y - b.y)]).sort((p, q) => p[1] - q[1]).slice(0, 2);
        near.forEach(([b]) => {
          const mx = (a.x + b.x) / 2 + (r() - 0.5) * 70;
          const my = (a.y + b.y) / 2 + (r() - 0.5) * 70;
          st.edges.push({ a, b, mx, my });
          lc.strokeStyle = `rgba(${a.self ? SELF : OTHER},0.5)`;
          lc.lineWidth = 1.8;
          lc.beginPath(); lc.moveTo(a.x, a.y); lc.quadraticCurveTo(mx, my, b.x, b.y); lc.stroke();
        });
      });
      // espelhamento entre as duas “mentes”: arcos tracejados entre pares
      const left = neurons.filter((n) => n.self).sort((p, q) => p.y - q.y);
      const right = neurons.filter((n) => !n.self).sort((p, q) => p.y - q.y);
      st.mirrors = [];
      left.forEach((a, i) => {
        const b = right[i % right.length];
        st.mirrors.push({ a, b });
        lc.setLineDash([3, 7]);
        lc.lineWidth = 1.3;
        lc.strokeStyle = 'rgba(255,226,170,0.45)';
        lc.beginPath(); lc.moveTo(a.x, a.y); lc.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 40, b.x, b.y); lc.stroke();
        lc.setLineDash([]);
      });
      st.layer = layer;
      st.neurons = neurons;
      st.pulses = st.edges.length ? Array.from({ length: 9 }, () => ({ e: st.edges[(r() * st.edges.length) | 0], u: r(), sp: 0.6 })) : [];
      st.rings = [];
      st.next = 0.3;
    },
    draw(c, t, dt) {
      const { ctx, w, h, st } = c;
      const d = Math.min(dt || 0.016, 0.05);
      ctx.drawImage(st.layer, 0, 0, w, h);
      st.next -= d;
      if (st.next <= 0) {
        const e = st.edges[(Math.random() * st.edges.length) | 0];
        if (e) st.pulses.push({ e, u: 0, sp: 0.55 + Math.random() * 0.4 });
        st.next = 0.18 + Math.random() * 0.35;
      }
      ctx.globalCompositeOperation = 'lighter';
      const alive = [];
      for (const p of st.pulses) {
        p.u += d * p.sp;
        const { a, b, mx, my } = p.e;
        const u = Math.min(p.u, 1);
        const x = (1 - u) * (1 - u) * a.x + 2 * (1 - u) * u * mx + u * u * b.x;
        const y = (1 - u) * (1 - u) * a.y + 2 * (1 - u) * u * my + u * u * b.y;
        glow(ctx, x, y, 22, a.self ? 'rgba(255,196,96,' : 'rgba(110,226,242,', 1);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, TAU); ctx.fill();
        if (p.u >= 1) {
          b.flash = t;
          if (Math.random() < 0.5) {
            const out = st.edges.filter((e) => e.a === b);
            if (out.length) alive.push({ e: out[(Math.random() * out.length) | 0], u: 0, sp: p.sp });
          }
          const m = st.mirrors.find((q) => q.a === b || q.b === b);
          if (m && Math.random() < 0.55) {
            const twin = m.a === b ? m.b : m.a;
            st.rings.push({ n: twin, t0: t + 0.6 });
          }
        } else alive.push(p);
      }
      st.pulses = alive;
      st.rings = st.rings.filter((q) => t - q.t0 < 1.6);
      for (const q of st.rings) {
        const u = (t - q.t0) / 1.6;
        if (u < 0) continue;
        ctx.strokeStyle = `rgba(255,214,140,${0.85 * (1 - u)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(q.n.x, q.n.y, 10 + u * 58, 0, TAU); ctx.stroke();
        q.n.flash = Math.max(q.n.flash, q.t0);
      }
      for (const n of st.neurons) {
        const fl = clamp(1 - (t - n.flash) / 0.9, 0, 1);
        if (fl > 0) glow(ctx, n.x, n.y, 44, n.self ? 'rgba(255,196,96,' : 'rgba(110,226,242,', 0.95 * fl);
      }
      ctx.globalCompositeOperation = 'source-over';
      veil(c, 0.42, 0.38);
    },
  };

  // ======================================================================================================
  // Método — folheando páginas: do sketch ao wireframe até o aplicativo pronto (astrofísica gamificada)
  // ======================================================================================================
  const FP = 12; // telas do app (sketch → wireframe → protótipo)
  const NP = FP + 1; // + a página 0: o brief do UX Writer, escrito à mão
  const FSTAGE = ['BRIEF · UX WRITING', 'SKETCH', 'SKETCH', 'SKETCH', 'SKETCH', 'WIREFRAME', 'WIREFRAME', 'WIREFRAME', 'WIREFRAME', 'PROTÓTIPO', 'PROTÓTIPO', 'PROTÓTIPO', 'APP PRONTO'];
  const WRITE = 7.6; // segundos de escrita antes de folhear
  const FCYCLE = WRITE + 9.4;
  const flipStart = (i) => WRITE + (i < NP - 1 ? 0.4 + i * 0.3 : 8.5);
  const flipDur = (i) => (i < NP - 1 ? 0.5 : 0.75);

  const wobbleLine = (ctx, r, x1, y1, x2, y2, amp) => {
    ctx.beginPath();
    ctx.moveTo(x1 + (r() - 0.5) * amp, y1 + (r() - 0.5) * amp);
    ctx.lineTo((x1 + x2) / 2 + (r() - 0.5) * amp, (y1 + y2) / 2 + (r() - 0.5) * amp);
    ctx.lineTo(x2 + (r() - 0.5) * amp, y2 + (r() - 0.5) * amp);
    ctx.stroke();
  };
  const wobbleRect = (ctx, r, x, y, w, h, amp) => {
    for (let k = 0; k < 2; k += 1) {
      wobbleLine(ctx, r, x, y, x + w, y, amp);
      wobbleLine(ctx, r, x + w, y, x + w, y + h, amp);
      wobbleLine(ctx, r, x + w, y + h, x, y + h, amp);
      wobbleLine(ctx, r, x, y + h, x, y, amp);
    }
  };
  const wobbleCircle = (ctx, r, x, y, rad, amp, turns = 1.08) => {
    ctx.beginPath();
    const a0 = r() * TAU;
    for (let k = 0; k <= 28; k += 1) {
      const a = a0 + (k / 28) * TAU * turns;
      const rr = rad + (r() - 0.5) * amp;
      if (k === 0) ctx.moveTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); else ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    ctx.stroke();
  };

  // Uma tela do app, em paisagem, em três níveis de fidelidade (i = 0…11).
  const drawAppPage = (ctx, W, H, i) => {
    const r = rngFrom(1000 + i * 17);
    const mode = i < 4 ? 0 : i < 8 ? 1 : 2;
    const q = (i - mode * 4) / 3; // refinamento dentro do nível
    const u = W / 100;
    const hv = H / 100;
    const E = {
      top: [0, 0, 100, 9], side: [0, 9, 15, 91], hero: [19, 13, 45, 52],
      c1: [67, 13, 30, 15], c2: [67, 31, 30, 15], c3: [67, 49, 30, 15],
      bar: [19, 70, 78, 4.5], s1: [19, 80, 24, 14], s2: [45, 80, 24, 14], s3: [71, 80, 26, 14],
    };
    const P = (e) => [e[0] * u, e[1] * hv, e[2] * u, e[3] * hv];
    const rad = Math.min(W, H) * 0.04;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, rad); ctx.clip();

    if (mode === 0) {
      // ---- sketch: grafite sobre papel pautado
      ctx.fillStyle = '#f6efdc'; ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = 'rgba(100,130,170,0.2)'; ctx.lineWidth = 1;
      for (let y = hv * 7; y < H; y += hv * 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(200,90,80,0.35)'; ctx.beginPath(); ctx.moveTo(4 * u, 0); ctx.lineTo(4 * u, H); ctx.stroke();
      const amp = (1 - q * 0.6) * W * 0.012;
      ctx.strokeStyle = 'rgba(48,46,56,0.88)'; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
      wobbleRect(ctx, r, ...P(E.hero), amp);
      wobbleRect(ctx, r, ...P(E.side), amp);
      wobbleLine(ctx, r, 22 * u, 5 * hv, 46 * u, 5 * hv, amp);
      if (i >= 1) { for (const k of ['c1', 'c2', 'c3']) wobbleRect(ctx, r, ...P(E[k]), amp); }
      if (i >= 2) {
        wobbleCircle(ctx, r, 41.5 * u, 39 * hv, 11 * hv, amp);
        ctx.save(); ctx.translate(41.5 * u, 39 * hv); ctx.rotate(-0.4); ctx.scale(1, 0.32); wobbleCircle(ctx, r, 0, 0, 20 * hv, amp, 1.0); ctx.restore();
        for (let k = 0; k < 5; k += 1) wobbleCircle(ctx, r, 3 * u + 0, (16 + k * 9) * hv, 1.3 * u, amp * 0.4);
      }
      if (i >= 3) {
        wobbleRect(ctx, r, ...P(E.bar), amp);
        ctx.fillStyle = 'rgba(48,46,56,0.35)'; ctx.fillRect(19.6 * u, 70.6 * hv, 46 * u, 3.3 * hv);
        for (const k of ['s1', 's2', 's3']) wobbleRect(ctx, r, ...P(E[k]), amp);
        ctx.fillStyle = 'rgba(190,60,50,0.9)';
        ctx.font = `${H * 0.09}px "Heart Breaking Bad", "Comic Sans MS", cursive`;
        ctx.fillText('XP?', 80 * u, 68 * hv);
        ctx.strokeStyle = 'rgba(190,60,50,0.85)'; wobbleLine(ctx, r, 78 * u, 68 * hv, 72 * u, 72 * hv, amp);
      }
      ctx.strokeStyle = 'rgba(48,46,56,0.6)';
      if (i >= 1) for (const k of ['c1', 'c2', 'c3']) {
        const [x, y, , hgt] = P(E[k]);
        wobbleCircle(ctx, r, x + 5 * u, y + hgt / 2, 2.6 * hv, amp * 0.6);
        wobbleLine(ctx, r, x + 11 * u, y + hgt * 0.35, x + 26 * u, y + hgt * 0.35, amp * 0.8);
        wobbleLine(ctx, r, x + 11 * u, y + hgt * 0.65, x + 22 * u, y + hgt * 0.65, amp * 0.8);
      }
      for (let k = 0; k < 5; k += 1) { if (i >= 1) wobbleCircle(ctx, r, 7.5 * u, (18 + k * 12) * hv, 2.2 * hv, amp * 0.5); }
    } else if (mode === 1) {
      // ---- wireframe
      ctx.fillStyle = '#e9edf2'; ctx.fillRect(0, 0, W, H);
      const box = (e, fill) => { const [x, y, w, h] = P(e); ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.strokeStyle = '#8b95a3'; ctx.lineWidth = 1.2; ctx.strokeRect(x, y, w, h); };
      const bar = (x, y, w, h, c = '#b6bec9') => { ctx.fillStyle = c; ctx.fillRect(x * u, y * hv, w * u, h * hv); };
      box(E.top, '#d3d9e1'); bar(3, 3, 22, 3, '#8e98a6'); ctx.fillStyle = '#9aa4b2'; ctx.beginPath(); ctx.arc(95 * u, 4.5 * hv, 2.6 * hv, 0, TAU); ctx.fill();
      box(E.side, '#dde2e9');
      for (let k = 0; k < 5; k += 1) { ctx.fillStyle = '#9aa4b2'; ctx.beginPath(); ctx.arc(7.5 * u, (19 + k * 14) * hv, 2.6 * hv, 0, TAU); ctx.fill(); bar(3, 18 + k * 14 + 4.5, 9, 1.4); }
      box(E.hero, '#dde2e9');
      const [hx, hy, hw, hh] = P(E.hero);
      ctx.strokeStyle = '#a6afbc'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + hw, hy + hh); ctx.moveTo(hx + hw, hy); ctx.lineTo(hx, hy + hh); ctx.stroke();
      if (q > 0.2) { ctx.strokeStyle = '#6f7a89'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(41.5 * u, 39 * hv, 11 * hv, 0, TAU); ctx.stroke(); }
      box(E.bar, '#cfd6df'); ctx.fillStyle = '#7b8696'; ctx.fillRect(19 * u, 70 * hv, 48 * u, 4.5 * hv);
      for (const k of ['c1', 'c2', 'c3']) {
        box(E[k], '#dfe4ea');
        const [x, y, , hgt] = P(E[k]);
        ctx.fillStyle = '#b6bec9'; ctx.beginPath(); ctx.arc(x + 5.5 * u, y + hgt / 2, 3 * hv, 0, TAU); ctx.fill();
        bar(E[k][0] + 11, E[k][1] + 4, 14, 2, '#8e98a6'); bar(E[k][0] + 11, E[k][1] + 9, 10, 1.5);
        if (q > 0.5) { ctx.strokeStyle = '#7b8696'; ctx.lineWidth = 1; ctx.strokeRect(x + 22 * u, y + hgt * 0.3, 6 * u, hgt * 0.4); }
      }
      for (const k of ['s1', 's2', 's3']) { box(E[k], '#dfe4ea'); bar(E[k][0] + 2, E[k][1] + 4, 12, 2, '#8e98a6'); bar(E[k][0] + 2, E[k][1] + 8, 8, 1.6); }
      if (q > 0.66) {
        ctx.fillStyle = '#4b5563'; ctx.font = `600 ${H * 0.055}px ui-sans-serif, system-ui, sans-serif`;
        ctx.fillText('Nível 7', 3 * u, 6 * hv); ctx.fillText('Missões', 67.8 * u, 11.4 * hv);
      }
    } else {
      // ---- protótipo de alta fidelidade → app pronto
      const g = ctx.createLinearGradient(0, 0, W, H);
      g.addColorStop(0, q < 0.34 ? '#14183a' : '#090d2c'); g.addColorStop(1, q < 0.34 ? '#23204f' : '#2a1a5a');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      if (q > 0.3) { for (let k = 0; k < 60; k += 1) { ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; ctx.fillRect(r() * W, r() * H, 1.4, 1.4); } }
      ctx.fillStyle = 'rgba(8,10,40,0.7)'; ctx.fillRect(...P(E.top)); ctx.fillRect(...P(E.side));
      ctx.fillStyle = '#f4efe6'; ctx.font = `700 ${H * 0.058}px ui-sans-serif, system-ui, sans-serif`;
      ctx.fillText('Astro Quest', 3 * u, 6.2 * hv);
      ctx.fillStyle = '#ffcf5c'; ctx.beginPath(); ctx.arc(95 * u, 4.5 * hv, 3 * hv, 0, TAU); ctx.fill();
      ctx.fillStyle = '#3a2a00'; ctx.font = `800 ${H * 0.04}px ui-sans-serif, sans-serif`; ctx.textAlign = 'center'; ctx.fillText('7', 95 * u, 5.9 * hv); ctx.textAlign = 'left';
      const sideCols = ['#ffd25c', '#8d88c8', '#8d88c8', '#8d88c8', '#8d88c8'];
      for (let k = 0; k < 5; k += 1) { ctx.fillStyle = sideCols[k]; ctx.beginPath(); ctx.arc(7.5 * u, (19 + k * 14) * hv, 2.8 * hv, 0, TAU); ctx.fill(); }
      const [hx, hy, hw, hh] = P(E.hero);
      const hg = ctx.createLinearGradient(hx, hy, hx + hw, hy + hh);
      hg.addColorStop(0, '#2b2f78'); hg.addColorStop(1, '#4b2a86');
      ctx.fillStyle = hg; ctx.beginPath(); ctx.roundRect(hx, hy, hw, hh, 2.5 * hv); ctx.fill();
      const px = 41.5 * u; const py = 39 * hv; const pr = 12 * hv;
      if (q > 0.34) glow(ctx, px, py, pr * 2.6, 'rgba(255,170,90,', 0.45);
      const pg = ctx.createRadialGradient(px - pr * 0.3, py - pr * 0.3, 1, px, py, pr);
      pg.addColorStop(0, q > 0.34 ? '#ffd08a' : '#e7a45e'); pg.addColorStop(1, q > 0.34 ? '#b5471f' : '#c76a35');
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(px, py); ctx.rotate(-0.4); ctx.scale(1, 0.32);
      ctx.strokeStyle = q > 0.34 ? 'rgba(160,230,255,0.9)' : 'rgba(160,230,255,0.6)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, pr * 2.1, 0, TAU); ctx.stroke();
      ctx.restore();
      ctx.fillStyle = '#9fe8ff'; ctx.beginPath(); ctx.arc(px + Math.cos(0.6) * pr * 2, py + Math.sin(0.6) * pr * 0.65, 2.4 * hv * 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = '#f4efe6'; ctx.font = `600 ${H * 0.048}px ui-sans-serif, sans-serif`;
      ctx.fillText('Órbitas · Missão 3', hx + 2.5 * u, hy + hh - 3 * hv);
      const [bx, by, bw, bh] = P(E.bar);
      ctx.fillStyle = 'rgba(255,255,255,0.14)'; ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, bh / 2); ctx.fill();
      const xg = ctx.createLinearGradient(bx, 0, bx + bw * 0.62, 0); xg.addColorStop(0, '#5fd0ff'); xg.addColorStop(1, '#c58bff');
      ctx.fillStyle = xg; ctx.beginPath(); ctx.roundRect(bx, by, bw * 0.62, bh, bh / 2); ctx.fill();
      ctx.fillStyle = '#d7d2ff'; ctx.font = `600 ${H * 0.036}px ui-sans-serif, sans-serif`; ctx.fillText('1.240 / 2.000 XP', bx, by - 1.2 * hv);
      const items = [['Ir a Marte', '+120 XP', '#ff7a59', '255,122,89'], ['Halley', '+80 XP', '#5fd0ff', '95,208,255'], ['Variáveis', '+60 XP', '#ffd25c', '255,210,92']];
      ['c1', 'c2', 'c3'].forEach((k, n) => {
        const [x, y, w, hgt] = P(E[k]);
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.roundRect(x, y, w, hgt, 1.8 * hv); ctx.fill();
        if (q > 0.34) { ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 1; ctx.stroke(); }
        glow(ctx, x + 5.5 * u, y + hgt / 2, 5.5 * hv, `rgba(${items[n][3]},`, 0.5);
        ctx.fillStyle = items[n][2]; ctx.beginPath(); ctx.arc(x + 5.5 * u, y + hgt / 2, 3.2 * hv, 0, TAU); ctx.fill();
        ctx.fillStyle = '#f4efe6'; ctx.font = `600 ${H * 0.042}px ui-sans-serif, sans-serif`; ctx.fillText(items[n][0], x + 11 * u, y + hgt * 0.45);
        ctx.fillStyle = '#b9b4e6'; ctx.font = `${H * 0.036}px ui-sans-serif, sans-serif`; ctx.fillText(items[n][1], x + 11 * u, y + hgt * 0.8);
        if (q > 0.6) { ctx.fillStyle = items[n][2]; ctx.beginPath(); ctx.roundRect(x + w - 8 * u, y + hgt * 0.28, 6 * u, hgt * 0.44, 1.2 * hv); ctx.fill(); }
      });
      const stats = [['Nível', '7', '#ffd25c'], ['Sequência', '12 dias', '#ff7a59'], ['Estrelas', '248', '#5fd0ff']];
      ['s1', 's2', 's3'].forEach((k, n) => {
        const [x, y, w, hgt] = P(E[k]);
        ctx.fillStyle = 'rgba(255,255,255,0.1)'; ctx.beginPath(); ctx.roundRect(x, y, w, hgt, 1.8 * hv); ctx.fill();
        ctx.fillStyle = '#b9b4e6'; ctx.font = `${H * 0.034}px ui-sans-serif, sans-serif`; ctx.fillText(stats[n][0], x + 2.2 * u, y + hgt * 0.38);
        ctx.fillStyle = stats[n][2]; ctx.font = `800 ${H * 0.06}px ui-sans-serif, sans-serif`; ctx.fillText(stats[n][1], x + 2.2 * u, y + hgt * 0.82);
      });
      if (q > 0.9) { for (let k = 0; k < 16; k += 1) { ctx.fillStyle = ['#ffd25c', '#5fd0ff', '#ff7a59', '#c58bff'][k % 4]; ctx.save(); ctx.translate(r() * W, r() * H * 0.5); ctx.rotate(r() * TAU); ctx.fillRect(-3, -1, 6, 2); ctx.restore(); } }
    }
    ctx.restore();
    ctx.strokeStyle = mode === 2 ? 'rgba(220,210,255,0.6)' : 'rgba(60,50,40,0.4)';
    ctx.lineWidth = mode === 2 ? 2.4 : 1.2;
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, rad); ctx.stroke();
  };

  // Página 0 — o brief do UX Writer, escrito à mão com caneta-tinteiro (revelação da esquerda p/ a direita).
  const BRIEF_LINES = [
    { k: 'Para quem', v: 'curiosos, de 15 a 99 anos', a: 1.5, d: 1.0 },
    { k: 'Problema', v: 'física parece “coisa de gênio”', a: 2.6, d: 1.1 },
    { k: 'Promessa', v: 'uma missão por dia, sem medo', a: 3.8, d: 1.1, mark: true },
    { k: 'Voz', v: 'curiosa · gentil · zero jargão', a: 5.0, d: 1.0 },
  ];
  const BRIEF_BUBBLES = [
    { t: 'Pronto para a Missão 3?', x: 0.07, y: 0.78, w: 0.4, a: 6.1, d: 0.7, c: '#2b6c8f' },
    { t: '+120 XP! Você orbitou Marte', x: 0.5, y: 0.78, w: 0.43, a: 6.5, d: 0.8, c: '#b0476a' },
  ];
  const clampW = (ctx, txt, size, maxW) => {
    ctx.font = `600 ${size}px "Portfolio Script", "Segoe Script", cursive`;
    const m = ctx.measureText(txt).width;
    return m > maxW ? size * (maxW / m) : size;
  };
  // desenha `txt` revelado até a fração `p`; devolve a posição da ponta da caneta
  const inkText = (ctx, txt, x, y, size, maxW, p, color) => {
    const sz = clampW(ctx, txt, size, maxW);
    ctx.font = `600 ${sz}px "Portfolio Script", "Segoe Script", cursive`;
    const tw = ctx.measureText(txt).width;
    ctx.save();
    ctx.beginPath(); ctx.rect(x - 4, y - sz * 1.1, (tw + 8) * p, sz * 1.5); ctx.clip();
    ctx.fillStyle = color; ctx.fillText(txt, x, y);
    ctx.restore();
    return { px: x + tw * p, py: y - sz * 0.25, tw, sz };
  };
  const drawBriefPage = (ctx, W, H, tau) => {
    const u = W / 100; const hv = H / 100;
    const rad = Math.min(W, H) * 0.04;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, rad); ctx.clip();
    ctx.fillStyle = '#f7f0dd'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(100,130,170,0.2)'; ctx.lineWidth = 1;
    for (let y = hv * 7; y < H; y += hv * 5) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(200,90,80,0.35)'; ctx.beginPath(); ctx.moveTo(4 * u, 0); ctx.lineTo(4 * u, H); ctx.stroke();
    const prog = (a, d) => clamp((tau - a) / d, 0, 1);
    let pen = null;
    const setPen = (o, p) => { if (p > 0 && p < 1) pen = o; };
    // carimbo em máquina de escrever
    const st = prog(0.0, 0.5);
    ctx.save(); ctx.translate(W - 6 * u, 8 * hv); ctx.rotate(0.06); ctx.globalAlpha = st;
    ctx.font = `700 ${H * 0.035}px "Portfolio Typewriter", ui-monospace, monospace`; ctx.textAlign = 'right';
    ctx.strokeStyle = 'rgba(176,71,42,0.7)'; ctx.lineWidth = 1.6; const stw = ctx.measureText('BRIEF · UX WRITING').width;
    ctx.strokeRect(-stw - 8, -H * 0.045, stw + 16, H * 0.065);
    ctx.fillStyle = 'rgba(176,71,42,0.85)'; ctx.fillText('BRIEF · UX WRITING', 0, 0); ctx.restore();
    // título
    const pt = prog(0.2, 1.1);
    const t1 = inkText(ctx, 'Astro Quest', 8 * u, 21 * hv, H * 0.18, 50 * u, pt, '#1f2a55');
    setPen(t1, pt);
    // sublinhado a marca-texto
    const pu = prog(1.2, 0.35);
    if (pu > 0) {
      ctx.save(); ctx.globalAlpha = 0.7; ctx.strokeStyle = '#e9b93a'; ctx.lineWidth = H * 0.028; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(8 * u, 25 * hv); ctx.quadraticCurveTo(26 * u, 27 * hv, (8 + 42 * pu) * u, 25 * hv); ctx.stroke(); ctx.restore();
    }
    ctx.font = `600 ${H * 0.058}px "Portfolio Script", cursive`; ctx.fillStyle = 'rgba(31,42,85,0.65)';
    ctx.globalAlpha = prog(0.9, 0.5); ctx.fillText('app de astrofísica gamificada · pt-BR', 8 * u, 32 * hv); ctx.globalAlpha = 1;
    // linhas do brief
    BRIEF_LINES.forEach((ln, n) => {
      const p = prog(ln.a, ln.d); if (p <= 0) return;
      const y = (41.5 + n * 9.2) * hv;
      const kp = Math.min(1, p * 2.2);
      const k = inkText(ctx, ln.k, 8 * u, y, H * 0.07, 24 * u, kp, '#b0392a');
      const vx = 8 * u + k.tw + 3.5 * u;
      if (ln.mark) {
        ctx.save(); ctx.globalAlpha = 0.45; ctx.fillStyle = '#ffe36b';
        const vw = ctx.measureText(ln.v).width;
        ctx.fillRect(vx - 4, y - H * 0.047, Math.max(0, (W - vx - 6 * u)) * clamp((p - 0.4) / 0.6, 0, 1), H * 0.058); ctx.restore();
      }
      const vp = clamp((p - 0.35) / 0.65, 0, 1);
      const v = inkText(ctx, '— ' + ln.v, vx - 2.6 * u, y, H * 0.07, W - vx - 4 * u, vp, '#1f2a55');
      setPen(vp > 0 ? v : k, p);
    });
    // microcopy: balões
    BRIEF_BUBBLES.forEach((bb) => {
      const p = prog(bb.a, bb.d); if (p <= 0) return;
      const x = bb.x * W; const y = bb.y * H; const w = bb.w * W; const h = H * 0.12;
      ctx.save();
      ctx.strokeStyle = bb.c; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.globalAlpha = Math.min(1, p * 2);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      const sc = 0.9 + 0.1 * smooth(0, 1, p);
      ctx.translate(x + w / 2, y + h / 2); ctx.scale(sc, sc); ctx.translate(-(x + w / 2), -(y + h / 2));
      ctx.beginPath(); ctx.roundRect(x, y, w, h, h * 0.45); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + w * 0.16, y + h); ctx.lineTo(x + w * 0.1, y + h + H * 0.045); ctx.lineTo(x + w * 0.27, y + h); ctx.stroke();
      ctx.restore();
      const q = inkText(ctx, bb.t, x + w * 0.07, y + h * 0.68, H * 0.062, w * 0.86, clamp((p - 0.3) / 0.7, 0, 1), bb.c);
      setPen(q, clamp((p - 0.3) / 0.7, 0, 1));
    });
    // caneta-tinteiro
    if (pen && tau < WRITE) {
      ctx.save(); ctx.translate(pen.px, pen.py); ctx.rotate(-0.95);
      const L = H * 0.3; const Wd = H * 0.03;
      ctx.fillStyle = '#1b1b26'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Wd * 0.5, -Wd * 1.6); ctx.lineTo(-Wd * 0.5, -Wd * 1.6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#7a1f2b'; ctx.fillRect(-Wd * 0.62, -L, Wd * 1.24, L - Wd * 1.6);
      ctx.fillStyle = '#d9b45a'; ctx.fillRect(-Wd * 0.66, -Wd * 4, Wd * 1.32, Wd * 0.5);
      ctx.restore();
      ctx.fillStyle = 'rgba(31,42,85,0.85)'; ctx.beginPath(); ctx.arc(pen.px, pen.py, 1.6, 0, TAU); ctx.fill();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(60,50,40,0.4)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, rad); ctx.stroke();
  };

  const flipbook = {
    still: 7.4,
    init() { try { document.fonts && document.fonts.load('600 40px "Portfolio Script"'); } catch {} },
    draw(c, t) {
      const { ctx, w, h } = c;
      // O palco é um espaço reservado no HTML (.method-stage): o bloco de rascunho fica ali, em paisagem.
      let sx = w * 0.1; let sy = h * 0.3; let sw = w * 0.8; let sh = Math.min(h * 0.4, 460);
      // medido no máximo a cada 1,5 s: o palco só muda com o layout, não a cada quadro
      if (!c.st.stage || (!c.frozen && t - c.st.stage.t > 1.5)) {
        try {
          const stage = c.host.querySelector('.method-stage');
          if (stage) {
            const sr = stage.getBoundingClientRect(); const hr = c.host.getBoundingClientRect();
            c.st.stage = { t, v: [sr.left - hr.left, sr.top - hr.top, sr.width, sr.height] };
          } else c.st.stage = { t, v: null };
        } catch { c.st.stage = { t, v: null }; }
      }
      if (c.st.stage.v) [sx, sy, sw, sh] = c.st.stage.v;
      const H = Math.min(sh * 0.86, sw / 1.62);
      const W = H * 1.6;
      const bx = sx + (sw - W) / 2;
      const by = sy + (sh - H) / 2 + sh * 0.03;
      const tau = t % FCYCLE;
      const f = Array.from({ length: NP }, (_, i) => clamp((tau - flipStart(i)) / flipDur(i), 0, 1));
      const page = (i) => (i === 0 ? drawBriefPage(ctx, W, H, tau > WRITE ? 99 : tau) : drawAppPage(ctx, W, H, i - 1));
      let base = f.findIndex((v) => v === 0);
      if (base < 0) base = 0;
      ctx.save();
      ctx.translate(bx, by);
      // sombra sobre a mesa e folhas empilhadas
      ctx.fillStyle = 'rgba(60,40,20,0.18)';
      ctx.beginPath(); ctx.ellipse(W / 2, H + H * 0.05, W * 0.52, H * 0.06, 0, 0, TAU); ctx.fill();
      for (let k = 4; k >= 1; k -= 1) {
        ctx.fillStyle = k % 2 ? '#e8dfc9' : '#f2ead6';
        ctx.strokeStyle = 'rgba(60,50,40,0.28)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.roundRect(k * 1.5, k * 3.5, W, H, H * 0.04); ctx.fill(); ctx.stroke();
      }
      page(base);
      // páginas em voo (a de menor índice fica por cima)
      for (let i = NP - 1; i >= 0; i -= 1) {
        const v = f[i];
        if (v <= 0 || v >= 1) continue;
        const e = v * v * (3 - 2 * v);
        const a = e * Math.PI;
        const ca = Math.cos(a);
        ctx.save();
        ctx.transform(ca, Math.sin(a) * 0.06, 0, 1, 0, -Math.sin(a) * H * 0.02);
        if (a < Math.PI / 2) page(i);
        else {
          ctx.globalAlpha = 1 - smooth(Math.PI / 2, Math.PI, a) * 0.9;
          ctx.fillStyle = '#ece3cd'; ctx.beginPath(); ctx.roundRect(0, 0, W, H, H * 0.04); ctx.fill();
          ctx.strokeStyle = 'rgba(60,50,40,0.3)'; ctx.stroke();
        }
        ctx.fillStyle = `rgba(0,0,0,${0.28 * Math.sin(a)})`;
        ctx.beginPath(); ctx.roundRect(0, 0, W, H, H * 0.04); ctx.fill();
        ctx.restore();
      }
      // lombada do bloco
      ctx.fillStyle = 'rgba(40,30,20,0.35)'; ctx.fillRect(-2, 0, 3, H);
      // lápis ao lado do bloco
      ctx.save(); ctx.translate(W * 0.97, H * 1.0); ctx.rotate(-0.12);
      const pl = W * 0.34; const pw = H * 0.045;
      ctx.fillStyle = '#e0a63a'; ctx.fillRect(-pl, -pw / 2, pl * 0.82, pw);
      ctx.fillStyle = '#c4852a'; ctx.fillRect(-pl, -pw / 2, pl * 0.82, pw * 0.3);
      ctx.fillStyle = '#e7c9a0'; ctx.beginPath(); ctx.moveTo(-pl * 0.18, -pw / 2); ctx.lineTo(0, 0); ctx.lineTo(-pl * 0.18, pw / 2); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#3a3a44'; ctx.beginPath(); ctx.moveTo(-pl * 0.045, -pw * 0.14); ctx.lineTo(0, 0); ctx.lineTo(-pl * 0.045, pw * 0.14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#d98b8b'; ctx.fillRect(-pl - pw * 0.7, -pw / 2, pw * 0.7, pw);
      ctx.restore();
      // etiqueta do estágio
      const idx = Math.min(base, NP - 1);
      ctx.font = '700 13px "Portfolio Typewriter", ui-monospace, monospace';
      ctx.fillStyle = 'rgba(60,48,36,0.9)';
      ctx.fillText(`${String(idx + 1).padStart(2, '0')}/${NP} · ${FSTAGE[idx]}`, 0, -10);
      for (let k = 0; k < 3; k += 1) {
        const act = (idx < 5 ? 0 : idx < 9 ? 1 : 2) === k;
        ctx.fillStyle = act ? '#b5471f' : 'rgba(60,48,36,0.25)';
        ctx.beginPath(); ctx.arc(W - 40 + k * 16, -14, act ? 4.5 : 3.2, 0, TAU); ctx.fill();
      }
      ctx.restore();
    },
  };

  // ======================================================================================================
  // Percurso — a equação de Dirac, do macro ao subatômico
  // ======================================================================================================
  const ZSTAGES = [
    { a: 0, b: 10, s0: 1, s1: 14, name: 'equação de Dirac · ≈ 10⁻¹ m', note: 'o macro: uma linha de tinta (1928)' },
    { a: 8.5, b: 18, s0: 0.3, s1: 5, name: 'tinta e fibras de papel · ≈ 10⁻⁴ m', note: 'o traço do ψ sobre a celulose' },
    { a: 16.5, b: 26, s0: 0.3, s1: 5, name: 'moléculas de celulose · ≈ 10⁻⁹ m', note: 'anéis de glicose, carbono e oxigênio' },
    { a: 24.5, b: 34, s0: 0.3, s1: 5, name: 'átomo · ≈ 10⁻¹⁰ m', note: 'o elétron que a equação descreve' },
    { a: 32.5, b: 42, s0: 0.3, s1: 5, name: 'núcleo e quarks · ≈ 10⁻¹⁵ m', note: 'prótons, glúons e o mar de vácuo' },
    { a: 40.5, b: 50, s0: 0.5, s1: 2.4, name: 'espinor ψ · mar de Dirac', note: 'matéria e antimatéria: pares elétron–pósitron' },
  ];
  const ZLOOP = 50;
  const zoom = {
    still: 3,
    init(c) {
      const r = rngFrom(53);
      const st = c.st;
      const narrow = c.w < 720;
      st.U = narrow ? Math.min(c.w * 0.42, 170) : Math.min(c.w * 0.2, c.h * 0.3, 250);
      st.cx = narrow ? c.w * 0.5 : Math.min(c.w * 0.25, 330);
      st.fibers = Array.from({ length: 70 }, () => ({ x0: (r() - 0.5) * 2.6, y0: (r() - 0.5) * 2.6, a: r() * TAU, len: 0.9 + r() * 1.3, bend: (r() - 0.5) * 1.2, wd: 0.006 + r() * 0.014 }));
      st.sea = Array.from({ length: 90 }, () => ({ a: r() * TAU, d: 0.15 + r() * 0.7, ph: r() * TAU, f: 1 + r() * 3 }));
      st.grain = Array.from({ length: 160 }, () => ({ x: (r() - 0.5) * 1.4, y: (r() - 0.5) * 1.4, s: 0.004 + r() * 0.012, a: 0.2 + r() * 0.5 }));
      st.stars = Array.from({ length: Math.round((c.w * c.h) / 9000) }, () => ({ x: r() * c.w, y: r() * c.h, s: r() * 1.2 + 0.3, p: r() * TAU, f: 0.4 + r() * 1.4 }));
    },
    draw(c, t) {
      const { ctx, w, h, st } = c;
      const U = st.U;
      const tt = t % ZLOOP;
      const cx = st.cx;
      // o foco acompanha o meio da janela, para a animação ficar sempre à vista
      let cy = h * 0.5;
      if (typeof c.top === 'number') cy = clamp(window.innerHeight * 0.5 - c.top, U * 1.7, Math.max(U * 1.7, h - U * 1.7));
      if (c.frozen) cy = Math.min(h * 0.5, Math.max(h * 0.3, U * 1.7));
      for (const s of st.stars) {
        ctx.fillStyle = `rgba(214,226,255,${0.18 + 0.2 * Math.sin(t * s.f + s.p)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.s, 0, TAU); ctx.fill();
      }
      let best = null;
      ZSTAGES.forEach((s, i) => {
        if (tt < s.a || tt > s.b) return;
        const u = (tt - s.a) / (s.b - s.a);
        const sc = Math.exp(lerp(Math.log(s.s0), Math.log(s.s1), i === 0 ? smooth(0.3, 1, u) : u));
        const al = smooth(0, 0.16, u) * (1 - smooth(0.84, 1, u));
        if (!best || al > best.al) best = { i, al };
        glow(ctx, cx, cy, U * 1.7, 'rgba(120,150,255,', 0.1 * al);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(sc, sc);
        ctx.globalAlpha = al;
        layers[i](ctx, U, t, sc, st, u);
        ctx.restore();
      });
      // retícula e legenda de escala
      ctx.strokeStyle = 'rgba(255,255,255,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, TAU);
      ctx.moveTo(cx - 16, cy); ctx.lineTo(cx - 9, cy); ctx.moveTo(cx + 9, cy); ctx.lineTo(cx + 16, cy);
      ctx.moveTo(cx, cy - 16); ctx.lineTo(cx, cy - 9); ctx.moveTo(cx, cy + 9); ctx.lineTo(cx, cy + 16);
      ctx.stroke();
      if (best) {
        const a = Math.min(1, best.al * 1.5);
        const ly = Math.min(h - 26, cy + U * 1.28);
        ctx.textAlign = 'center';
        ctx.font = '14px "Portfolio Typewriter", ui-monospace, monospace';
        ctx.fillStyle = `rgba(244,232,200,${0.95 * a})`;
        ctx.fillText(ZSTAGES[best.i].name, cx, ly);
        ctx.font = '12.5px "Portfolio Typewriter", ui-monospace, monospace';
        ctx.fillStyle = `rgba(200,214,255,${0.75 * a})`;
        ctx.fillText(ZSTAGES[best.i].note, cx, ly + 17);
        ctx.textAlign = 'left';
      }
    },
  };
  const layers = [
    // 0 · a equação de Dirac, escrita com tinta luminosa — o foco desce até o ψ
    (ctx, U, t, sc, st, u) => {
      const f = U * 0.22;
      const parts = [['(iγ', 0, 1], ['μ', -0.32, 0.55], ['∂', 0, 1], ['μ', 0.22, 0.55], [' − m)', 0, 1], ['ψ', 0, 1.25], [' = 0', 0, 1]];
      let x = 0;
      let xPsi = 0;
      let psiW = 0;
      const placed = parts.map(([s, dy, k], i) => {
        ctx.font = `italic ${f * k}px Georgia, "Times New Roman", serif`;
        const wd = ctx.measureText(s).width;
        if (i === 5) { xPsi = x; psiW = wd; }
        const o = { s, dy, k, x, wd };
        x += wd;
        return o;
      });
      const e = smooth(0.35, 0.85, u);
      const x0 = lerp(-x / 2, -(xPsi + psiW / 2), e);
      ctx.textBaseline = 'middle';
      for (const p of placed) {
        const isPsi = p.s === 'ψ';
        ctx.font = `italic ${f * p.k}px Georgia, "Times New Roman", serif`;
        ctx.shadowColor = isPsi ? 'rgba(255,200,90,0.95)' : 'rgba(150,190,255,0.8)';
        ctx.shadowBlur = (isPsi ? 18 : 10) / Math.sqrt(sc);
        ctx.fillStyle = isPsi ? '#ffd98a' : '#eef3ff';
        ctx.fillText(p.s, x0 + p.x, p.dy * f);
      }
      ctx.shadowBlur = 0;
      ctx.textBaseline = 'alphabetic';
    },
    // 1 · tinta sobre as fibras do papel
    (ctx, U, t, sc, st) => {
      ctx.lineCap = 'round';
      for (const fb of st.fibers) {
        const x0 = fb.x0 * U;
        const y0 = fb.y0 * U;
        const dx = Math.cos(fb.a) * fb.len * U * 0.5;
        const dy = Math.sin(fb.a) * fb.len * U * 0.5;
        const nx = -Math.sin(fb.a) * fb.bend * U * 0.4;
        const ny = Math.cos(fb.a) * fb.bend * U * 0.4;
        ctx.strokeStyle = 'rgba(255,240,215,0.5)';
        ctx.lineWidth = fb.wd * U;
        ctx.beginPath(); ctx.moveTo(x0 - dx, y0 - dy); ctx.quadraticCurveTo(x0 + nx, y0 + ny, x0 + dx, y0 + dy); ctx.stroke();
      }
      // o traço do ψ: uma faixa de tinta que penetra nas fibras
      ctx.strokeStyle = 'rgba(255,205,100,0.9)';
      ctx.lineWidth = U * 0.34;
      ctx.shadowColor = 'rgba(255,190,80,0.9)';
      ctx.shadowBlur = 14 / Math.sqrt(sc);
      ctx.beginPath(); ctx.moveTo(0, -U * 1.1); ctx.bezierCurveTo(U * 0.06, -U * 0.3, -U * 0.06, U * 0.3, 0, U * 1.1); ctx.stroke();
      ctx.shadowBlur = 0;
      for (const g of st.grain) {
        ctx.fillStyle = `rgba(255,226,150,${g.a})`;
        ctx.beginPath(); ctx.arc(g.x * U * 0.5, g.y * U * 1.4, g.s * U, 0, TAU); ctx.fill();
      }
    },
    // 2 · cadeias de celulose (anéis de glicose)
    (ctx, U, t, sc) => {
      const R = U * 0.11;
      const lw = Math.max(U * 0.007, 0.9 / sc);
      for (let row = -1; row <= 1; row += 1) {
        for (let k = -4; k <= 4; k += 1) {
          const x = k * R * 1.75 + (row % 2 ? R * 0.87 : 0);
          const y = row * R * 2.6;
          ctx.beginPath();
          for (let i = 0; i < 6; i += 1) {
            const a = (i / 6) * TAU + Math.PI / 6;
            const px = x + Math.cos(a) * R;
            const py = y + Math.sin(a) * R;
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.strokeStyle = 'rgba(190,255,225,0.9)';
          ctx.lineWidth = lw;
          ctx.stroke();
          ctx.fillStyle = 'rgba(255,130,130,0.95)';
          ctx.beginPath(); ctx.arc(x + R * 0.87, y + R * 0.5, R * 0.16, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.85)';
          ctx.beginPath(); ctx.arc(x, y - R * 1.35, R * 0.12, 0, TAU); ctx.fill();
          ctx.beginPath(); ctx.moveTo(x, y - R); ctx.lineTo(x, y - R * 1.35); ctx.stroke();
        }
      }
    },
    // 3 · átomo com nuvem eletrônica
    (ctx, U, t, sc) => {
      const lw = Math.max(U * 0.006, 0.9 / sc);
      glow(ctx, 0, 0, U * 1.1, 'rgba(110,150,255,', 0.3);
      for (let k = 0; k < 3; k += 1) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 3 + t * 0.06);
        ctx.strokeStyle = 'rgba(190,215,255,0.65)';
        ctx.lineWidth = lw;
        ctx.beginPath(); ctx.ellipse(0, 0, U * 0.95, U * 0.34, 0, 0, TAU); ctx.stroke();
        for (let e = 0; e < 2; e += 1) {
          const a = t * (0.9 + k * 0.25) + e * Math.PI + k;
          const ex = Math.cos(a) * U * 0.95;
          const ey = Math.sin(a) * U * 0.34;
          glow(ctx, ex, ey, U * 0.12, 'rgba(150,215,255,', 1);
          ctx.fillStyle = '#fff';
          ctx.beginPath(); ctx.arc(ex, ey, U * 0.03, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
      for (let i = 0; i < 12; i += 1) {
        const a = i * 2.4;
        const d = U * 0.06 * Math.sqrt(i / 12) * 2;
        ctx.fillStyle = i % 2 ? 'rgba(255,120,120,0.95)' : 'rgba(130,170,255,0.95)';
        ctx.beginPath(); ctx.arc(Math.cos(a) * d, Math.sin(a) * d, U * 0.036, 0, TAU); ctx.fill();
      }
    },
    // 4 · próton e quarks
    (ctx, U, t, sc, st) => {
      glow(ctx, 0, 0, U * 0.6, 'rgba(255,255,255,', 0.28);
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = Math.max(U * 0.006, 0.9 / sc);
      ctx.beginPath(); ctx.arc(0, 0, U * 0.45, 0, TAU); ctx.stroke();
      for (const s of st.sea) {
        ctx.fillStyle = `rgba(255,255,255,${0.3 + 0.3 * Math.sin(t * s.f + s.ph)})`;
        ctx.beginPath(); ctx.arc(Math.cos(s.a + t * 0.1) * U * s.d * 0.58, Math.sin(s.a + t * 0.1) * U * s.d * 0.58, U * 0.01, 0, TAU); ctx.fill();
      }
      const cols = ['255,90,90', '90,230,130', '110,150,255'];
      const pts = cols.map((_, i) => {
        const a = t * 0.5 + (i / 3) * TAU;
        return [Math.cos(a) * U * 0.19, Math.sin(a) * U * 0.19];
      });
      for (let i = 0; i < 3; i += 1) {
        const [x0, y0] = pts[i];
        const [x1, y1] = pts[(i + 1) % 3];
        ctx.strokeStyle = 'rgba(255,236,170,0.9)';
        ctx.lineWidth = Math.max(U * 0.007, 0.9 / sc);
        ctx.beginPath();
        for (let k = 0; k <= 24; k += 1) {
          const q = k / 24;
          const nx = -(y1 - y0);
          const ny = x1 - x0;
          const nl = Math.hypot(nx, ny) || 1;
          const off = Math.sin(q * 22 + t * 8) * U * 0.014;
          const x = lerp(x0, x1, q) + (nx / nl) * off;
          const y = lerp(y0, y1, q) + (ny / nl) * off;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      pts.forEach(([x, y], i) => {
        glow(ctx, x, y, U * 0.13, `rgba(${cols[i]},`, 1);
        ctx.fillStyle = `rgba(${cols[i]},1)`;
        ctx.beginPath(); ctx.arc(x, y, U * 0.055, 0, TAU); ctx.fill();
      });
    },
    // 5 · o mar de Dirac: estados de energia negativa e pares elétron–pósitron
    (ctx, U, t, sc) => {
      const gap = U * 0.22;
      const half = U * 1.15;
      const lw = Math.max(U * 0.006, 0.9 / sc);
      ctx.strokeStyle = 'rgba(190,210,255,0.8)';
      ctx.lineWidth = lw;
      for (const sgn of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(-half, sgn * gap); ctx.lineTo(half, sgn * gap); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(210,225,255,0.12)';
      ctx.fillRect(-half, gap, half * 2, U * 0.9);
      ctx.fillStyle = 'rgba(255,200,120,0.05)';
      ctx.fillRect(-half, -gap - U * 0.9, half * 2, U * 0.9);
      ctx.font = `italic ${U * 0.13}px Georgia, serif`;
      ctx.fillStyle = 'rgba(255,230,170,0.95)';
      ctx.textAlign = 'center';
      ctx.fillText('+mc²', half + U * 0.02, -gap + U * 0.04);
      ctx.fillText('−mc²', half + U * 0.02, gap + U * 0.14);
      ctx.fillText('E', 0, -gap - U * 0.95);
      ctx.textAlign = 'left';
      // mar preenchido (estados de energia negativa)
      const nx = 15;
      for (let row = 0; row < 4; row += 1) {
        for (let k = 0; k < nx; k += 1) {
          const x = -half + ((k + 0.5) / nx) * half * 2;
          const y = gap + U * (0.14 + row * 0.19);
          ctx.fillStyle = 'rgba(150,200,255,0.85)';
          ctx.beginPath(); ctx.arc(x, y, U * 0.034, 0, TAU); ctx.fill();
        }
      }
      // criação de pares: fóton → elétron (acima) + pósitron (buraco abaixo)
      for (let k = 0; k < 5; k += 1) {
        const ph = (t * 0.22 + k * 0.2) % 1;
        const x = -half + ((k * 3 + 2 + 0.5) / nx) * half * 2;
        const y0 = gap + U * 0.14;
        const y1 = -gap - U * (0.2 + 0.12 * (k % 3));
        const up = smooth(0.12, 0.34, ph) * (1 - smooth(0.72, 0.92, ph));
        if (ph < 0.14) {
          ctx.strokeStyle = `rgba(255,240,170,${0.95 * (1 - ph / 0.14)})`;
          ctx.lineWidth = lw * 1.6;
          ctx.beginPath();
          for (let q = 0; q <= 30; q += 1) {
            const xx = x - U * 0.9 + (q / 30) * U * 0.9;
            const yy = y0 + Math.sin(q * 1.2) * U * 0.03;
            if (q === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
          }
          ctx.stroke();
        }
        if (up > 0) {
          const ey = lerp(y0, y1, up);
          glow(ctx, x, ey, U * 0.16, 'rgba(120,225,255,', up);
          ctx.fillStyle = `rgba(230,250,255,${up})`;
          ctx.beginPath(); ctx.arc(x, ey, U * 0.05, 0, TAU); ctx.fill();
          ctx.strokeStyle = `rgba(255,140,200,${up})`;
          ctx.lineWidth = lw * 1.8;
          ctx.fillStyle = 'rgba(8,10,28,0.9)';
          ctx.beginPath(); ctx.arc(x, y0, U * 0.05, 0, TAU); ctx.fill(); ctx.stroke();
          glow(ctx, x, y0, U * 0.15, 'rgba(255,120,190,', 0.7 * up);
        }
      }
    },
  ];

  // ======================================================================================================
  // Contato — céu profundo: estrelas, nebulosas, planetas, asteroides, cometas e estrelas cadentes
  // ======================================================================================================
  const STAR_COLS = ['255,255,255', '190,215,255', '255,232,190', '255,200,220', '200,255,240'];
  const cosmos = {
    still: 7,
    init(c) {
      const r = rngFrom(71);
      const { w, h, st } = c;
      const m = Math.min(w, h);
      st.stars = Array.from({ length: clamp(Math.round((w * h) / 1500), 160, 760) }, () => {
        const big = r() < 0.07;
        return { x: r() * w, y: r() * h, s: big ? 1.4 + r() * 1.3 : 0.35 + r() * 0.95, p: r() * TAU, f: 0.5 + r() * 2.6, col: STAR_COLS[(r() * STAR_COLS.length) | 0], big, z: 0.2 + r() * 0.8 };
      });
      st.neb = [
        { x: 0.78, y: 0.3, r: 0.5, col: '120,70,200', a: 0.2 },
        { x: 0.2, y: 0.86, r: 0.46, col: '40,110,190', a: 0.17 },
        { x: 0.52, y: 0.1, r: 0.36, col: '200,70,140', a: 0.12 },
        { x: 0.95, y: 0.9, r: 0.4, col: '40,170,170', a: 0.12 },
      ];
      st.ast = Array.from({ length: clamp(Math.round(w / 12), 40, 110) }, () => ({
        a: r() * TAU, d: 0.86 + r() * 0.28, sp: 0.012 + r() * 0.02, s: 1.6 + r() * 4.2, rot: r() * TAU, rs: (r() - 0.5) * 1.4,
        pts: Array.from({ length: 7 }, (_, k) => [(k / 7) * TAU, 0.6 + r() * 0.55]), tone: 90 + ((r() * 70) | 0),
      }));
      st.m = m;
      st.gal = Array.from({ length: 220 }, () => { const arm = (r() * 2) | 0; const d = Math.pow(r(), 0.7); return { a: arm * Math.PI + d * 5.2 + (r() - 0.5) * 0.5, d, s: 0.4 + r() * 0.9 }; });
    },
    draw(c, t) {
      const { ctx, w, h, st } = c;
      const m = st.m;
      const narrow = w < 720;
      // nebulosas
      for (const n of st.neb) glow(ctx, w * n.x + Math.sin(t * 0.05 + n.x * 9) * 14, h * n.y + Math.cos(t * 0.04 + n.y * 7) * 10, Math.max(w, h) * n.r, `rgba(${n.col},`, n.a);
      // estrelas
      for (const s of st.stars) {
        const tw = 0.55 + 0.45 * Math.sin(t * s.f + s.p);
        const x = (s.x + t * 1.2 * s.z) % w;
        ctx.fillStyle = `rgba(${s.col},${(0.45 + 0.5 * tw) * (s.big ? 1 : 0.9)})`;
        ctx.beginPath(); ctx.arc(x, s.y, s.s * (0.85 + 0.3 * tw), 0, TAU); ctx.fill();
        if (s.big) {
          ctx.globalCompositeOperation = 'lighter';
          glow(ctx, x, s.y, 9 + 6 * tw, `rgba(${s.col},`, 0.5 * tw);
          ctx.strokeStyle = `rgba(${s.col},${0.4 * tw})`; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(x - 9 * tw - 3, s.y); ctx.lineTo(x + 9 * tw + 3, s.y); ctx.moveTo(x, s.y - 9 * tw - 3); ctx.lineTo(x, s.y + 9 * tw + 3); ctx.stroke();
          ctx.globalCompositeOperation = 'source-over';
        }
      }
      // galáxia espiral distante
      {
        const gx = narrow ? w * 0.78 : w * 0.56;
        const gy = narrow ? h * 0.14 : h * 0.78;
        const gr = m * (narrow ? 0.12 : 0.15);
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, gx, gy, gr * 0.9, 'rgba(255,225,190,', 0.3);
        ctx.save(); ctx.translate(gx, gy); ctx.scale(1, 0.42); ctx.rotate(-0.5);
        for (const g of st.gal) {
          const a = g.a + t * 0.05 * (1.2 - g.d);
          ctx.fillStyle = `rgba(${g.d < 0.35 ? '255,230,190' : '170,200,255'},${0.8 * (1 - g.d * 0.55)})`;
          ctx.beginPath(); ctx.arc(Math.cos(a) * g.d * gr, Math.sin(a) * g.d * gr, g.s, 0, TAU); ctx.fill();
        }
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
      // planetas
      const planet = (x, y, rad, kind) => {
        ctx.save();
        if (kind === 'gas') {
          ctx.translate(x, y); ctx.rotate(-0.32);
          // anel (metade de trás)
          const ring = (front) => {
            ctx.save(); ctx.scale(1, 0.26);
            for (const [r0, r1, al] of [[1.45, 1.62, 0.5], [1.68, 1.95, 0.38], [2.0, 2.12, 0.25]]) {
              ctx.strokeStyle = `rgba(232,208,160,${al})`; ctx.lineWidth = (r1 - r0) * rad;
              ctx.beginPath(); ctx.arc(0, 0, (r0 + r1) / 2 * rad, front ? 0 : Math.PI, front ? Math.PI : TAU); ctx.stroke();
            }
            ctx.restore();
          };
          ring(false);
          const g = ctx.createRadialGradient(-rad * 0.35, -rad * 0.4, rad * 0.1, 0, 0, rad);
          g.addColorStop(0, '#f6dcae'); g.addColorStop(0.55, '#c78f55'); g.addColorStop(1, '#6b3d24');
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.clip();
          for (let k = -4; k <= 4; k += 1) { ctx.fillStyle = `rgba(${k % 2 ? '120,66,36' : '255,230,190'},${k % 2 ? 0.32 : 0.2})`; ctx.fillRect(-rad, k * rad * 0.2 - rad * 0.05 + Math.sin(t * 0.2 + k) * rad * 0.01, rad * 2, rad * 0.11); }
          const sh = ctx.createRadialGradient(-rad * 0.5, -rad * 0.5, rad * 0.5, -rad * 0.2, -rad * 0.2, rad * 1.5);
          sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,0.82)');
          ctx.fillStyle = sh; ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
          ctx.restore();
          ring(true);
        } else {
          ctx.translate(x, y);
          const pal = kind === 'ice' ? ['#d6f6ff', '#4ea6c9', '#16466a'] : ['#f0a47a', '#b04a2c', '#4a1a14'];
          const g = ctx.createRadialGradient(-rad * 0.4, -rad * 0.4, rad * 0.1, 0, 0, rad);
          g.addColorStop(0, pal[0]); g.addColorStop(0.55, pal[1]); g.addColorStop(1, pal[2]);
          ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.fill();
          ctx.save(); ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.clip();
          if (kind === 'ice') { ctx.strokeStyle = 'rgba(255,255,255,0.28)'; ctx.lineWidth = rad * 0.07; for (let k = -2; k <= 2; k += 1) { ctx.beginPath(); ctx.ellipse(0, k * rad * 0.3, rad * 1.1, rad * 0.16, 0.2 + t * 0.01, 0, TAU); ctx.stroke(); } }
          else { for (const [cx2, cy2, cr] of [[-0.2, -0.1, 0.22], [0.3, 0.2, 0.15], [-0.05, 0.45, 0.12], [0.35, -0.35, 0.1]]) { ctx.fillStyle = 'rgba(60,18,12,0.35)'; ctx.beginPath(); ctx.arc(cx2 * rad, cy2 * rad, cr * rad, 0, TAU); ctx.fill(); } }
          const sh = ctx.createRadialGradient(-rad * 0.5, -rad * 0.5, rad * 0.5, -rad * 0.2, -rad * 0.2, rad * 1.5);
          sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,10,0.85)');
          ctx.fillStyle = sh; ctx.fillRect(-rad, -rad, rad * 2, rad * 2);
          ctx.restore();
          // atmosfera
          ctx.strokeStyle = kind === 'ice' ? 'rgba(170,230,255,0.45)' : 'rgba(255,170,120,0.35)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(0, 0, rad + 1, Math.PI * 0.95, Math.PI * 1.65); ctx.stroke();
          // lua
          const ma = t * (kind === 'ice' ? 0.5 : 0.8);
          const mx = Math.cos(ma) * rad * 1.9;
          const my = Math.sin(ma) * rad * 0.55;
          if (Math.sin(ma) < 0 || true) {
            ctx.fillStyle = '#cfcfd6'; ctx.beginPath(); ctx.arc(mx, my, rad * 0.18, 0, TAU); ctx.fill();
            ctx.fillStyle = 'rgba(0,0,15,0.45)'; ctx.beginPath(); ctx.arc(mx + rad * 0.06, my + rad * 0.05, rad * 0.18, 0, TAU); ctx.fill();
          }
        }
        ctx.restore();
      };
      ctx.globalCompositeOperation = 'lighter';
      const R1 = m * 0.12;
      glow(ctx, w * (narrow ? 0.84 : 0.9), h * (narrow ? 0.3 : 0.2), R1 * 3, 'rgba(255,190,120,', 0.14);
      glow(ctx, w * 0.62, h * (narrow ? 0.9 : 0.14), m * 0.07 * 3, 'rgba(120,210,255,', 0.1);
      ctx.globalCompositeOperation = 'source-over';
      planet(w * (narrow ? 0.84 : 0.9) + Math.sin(t * 0.05) * 6, h * (narrow ? 0.3 : 0.2) + Math.cos(t * 0.04) * 5, R1, 'gas');
      planet(w * 0.62 + Math.cos(t * 0.06) * 8, h * (narrow ? 0.9 : 0.14) + Math.sin(t * 0.05) * 6, m * 0.07, 'ice');
      planet(w * (narrow ? 0.12 : 0.42), h * (narrow ? 0.62 : 0.88) + Math.sin(t * 0.07) * 6, m * 0.045, 'red');

      // cinturão de asteroides
      {
        const bx = w * 0.45;
        const by = h * 1.62;
        const rx = w * 0.72;
        const ry = h * 0.82;
        ctx.save();
        for (const a of st.ast) {
          const an = a.a + t * a.sp;
          const x = bx + Math.cos(an) * rx * a.d;
          const y = by - Math.abs(Math.sin(an)) * ry * a.d;
          if (x < -20 || x > w + 20 || y < -20 || y > h + 20) continue;
          ctx.save(); ctx.translate(x, y); ctx.rotate(a.rot + t * a.rs);
          ctx.beginPath();
          a.pts.forEach(([ang, k], i) => { const px = Math.cos(ang) * a.s * k; const py = Math.sin(ang) * a.s * k; if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
          ctx.closePath();
          ctx.fillStyle = `rgb(${a.tone},${a.tone - 12},${a.tone - 22})`; ctx.fill();
          ctx.strokeStyle = 'rgba(255,240,220,0.5)'; ctx.lineWidth = 0.7; ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // cometas (cada um num ciclo próprio; a trajetória muda a cada passagem)
      ctx.globalCompositeOperation = 'lighter';
      const CP = [7, 10, 13, 19];
      CP.forEach((P, k) => {
        const tt = t + k * 5.3;
        const cyc = Math.floor(tt / P);
        const u0 = (tt / P) % 1;
        const vis = 0.34;
        if (u0 > vis) return;
        const u = u0 / vis;
        const rr = rngFrom(k * 977 + cyc * 131 + 5);
        const fromTop = rr() < 0.6;
        const x0 = fromTop ? rr() * w : -0.05 * w;
        const y0 = fromTop ? -0.08 * h : rr() * h * 0.7;
        const ang = fromTop ? Math.PI * (0.32 + rr() * 0.3) : Math.PI * (0.05 + rr() * 0.18);
        const len = Math.hypot(w, h) * 1.25;
        const x = x0 + Math.cos(ang) * len * u;
        const y = y0 + Math.sin(ang) * len * u;
        const fade = smooth(0, 0.08, u) * (1 - smooth(0.9, 1, u));
        const tl = m * (0.3 + 0.18 * rr());
        const tx = x - Math.cos(ang) * tl;
        const ty = y - Math.sin(ang) * tl;
        const g = ctx.createLinearGradient(x, y, tx, ty);
        g.addColorStop(0, `rgba(210,240,255,${0.9 * fade})`);
        g.addColorStop(0.3, `rgba(120,190,255,${0.4 * fade})`);
        g.addColorStop(1, 'rgba(120,190,255,0)');
        ctx.strokeStyle = g; ctx.lineCap = 'round';
        ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(tx, ty); ctx.stroke();
        // cauda de poeira, curva e dourada
        const g2 = ctx.createLinearGradient(x, y, tx, ty);
        g2.addColorStop(0, `rgba(255,220,160,${0.55 * fade})`); g2.addColorStop(1, 'rgba(255,200,120,0)');
        ctx.strokeStyle = g2; ctx.lineWidth = 9;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo((x + tx) / 2 + Math.sin(ang) * 26, (y + ty) / 2 - Math.cos(ang) * 26, tx + Math.sin(ang) * 40, ty - Math.cos(ang) * 40); ctx.stroke();
        for (let q = 0; q < 14; q += 1) {
          const f = q / 14;
          ctx.fillStyle = `rgba(255,240,210,${0.6 * (1 - f) * fade})`;
          ctx.beginPath(); ctx.arc(lerp(x, tx, f) + Math.sin(q * 9 + t * 3) * 4, lerp(y, ty, f) + Math.cos(q * 7 + t * 3) * 4, 1.4 * (1 - f) + 0.4, 0, TAU); ctx.fill();
        }
        glow(ctx, x, y, 26, 'rgba(210,240,255,', 0.9 * fade);
        ctx.fillStyle = `rgba(255,255,255,${fade})`; ctx.beginPath(); ctx.arc(x, y, 3.2, 0, TAU); ctx.fill();
      });
      // estrelas cadentes
      for (let k = 0; k < 4; k += 1) {
        const P = 3.1 + k * 0.9;
        const tt = t + k * 1.7;
        const cyc = Math.floor(tt / P);
        const u0 = (tt / P) % 1;
        if (u0 > 0.14) continue;
        const u = u0 / 0.14;
        const rr = rngFrom(k * 313 + cyc * 17 + 3);
        const x0 = rr() * w * 1.1;
        const y0 = rr() * h * 0.6;
        const ang = Math.PI * (0.2 + rr() * 0.15);
        const sp = m * (0.9 + rr() * 0.6);
        const x = x0 + Math.cos(ang) * sp * u;
        const y = y0 + Math.sin(ang) * sp * u;
        const tl = m * 0.12;
        const g = ctx.createLinearGradient(x, y, x - Math.cos(ang) * tl, y - Math.sin(ang) * tl);
        const al = Math.sin(u * Math.PI);
        g.addColorStop(0, `rgba(255,255,255,${al})`); g.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 1.8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(ang) * tl, y - Math.sin(ang) * tl); ctx.stroke();
      }
      // pulsar
      {
        const px = narrow ? w * 0.22 : w * 0.7;
        const py = narrow ? h * 0.78 : h * 0.52;
        const pu = Math.pow(Math.max(0, Math.sin(t * 5)), 6);
        glow(ctx, px, py, 24 + 16 * pu, 'rgba(160,230,255,', 0.25 + 0.55 * pu);
        ctx.strokeStyle = `rgba(160,230,255,${0.2 + 0.4 * pu})`; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(px, py - 60 - 20 * pu); ctx.lineTo(px, py + 60 + 20 * pu); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
      veil(c, 0.42, 0.25);
    },
  };

  // ======================================================================================================
  // Arquitetura (peça do sistema) — relógio desmontado: engrenagens, escape, balanço e ponteiros soltos
  // ======================================================================================================
  const gearPath = (ctx, r, teeth, depth) => {
    const n = teeth * 4;
    ctx.beginPath();
    for (let i = 0; i < n; i += 1) {
      const a = (i / n) * TAU;
      const k = i % 4;
      const rr = k === 1 || k === 2 ? r : r - depth;
      const aa = a + (k === 1 ? -0.02 : k === 2 ? 0.02 : 0);
      if (i === 0) ctx.moveTo(Math.cos(aa) * rr, Math.sin(aa) * rr); else ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
    }
    ctx.closePath();
  };
  const drawGear = (ctx, x, y, r, teeth, rot, o = {}) => {
    const depth = r * 0.14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    gearPath(ctx, r, teeth, depth);
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, r * 0.1, 0, 0, r);
    g.addColorStop(0, o.hi || '#8a6f3e'); g.addColorStop(1, o.lo || '#2a2016');
    ctx.fillStyle = g; ctx.fill();
    ctx.lineWidth = 1.3; ctx.strokeStyle = o.edge || 'rgba(214,180,110,0.75)'; ctx.stroke();
    // aro interno e raios vazados
    const inner = r - depth * 1.9;
    ctx.globalCompositeOperation = 'destination-out';
    const sp = o.spokes || 5;
    for (let i = 0; i < sp; i += 1) {
      const a0 = (i / sp) * TAU + 0.12;
      const a1 = ((i + 1) / sp) * TAU - 0.12;
      ctx.beginPath();
      ctx.arc(0, 0, inner, a0, a1); ctx.arc(0, 0, r * 0.3, a1, a0, true); ctx.closePath(); ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(214,180,110,0.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(0, 0, inner, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.3, 0, TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(14,10,8,0.95)'; ctx.beginPath(); ctx.arc(0, 0, r * 0.1, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(230,200,130,0.8)'; ctx.stroke();
    ctx.restore();
  };

  const clockwork = {
    still: 3,
    init(c) {
      const r = rngFrom(91);
      c.st.motes = Array.from({ length: 46 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 1.3, sp: 0.01 + r() * 0.03, p: r() * TAU }));
      c.st.screws = Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * TAU + r(), d: 0.46 + r() * 0.12, rot: r() * TAU }));
    },
    draw(c, t) {
      const { ctx, w, h, st } = c;
      const m = Math.min(w, h);
      const cx = w * 0.5;
      const cy = h * 0.5;
      const breathe = 1 + 0.07 * Math.sin(t * 0.3);
      const at = (px, py) => [cx + px * m * breathe, cy + py * m * breathe];
      // luz de vela, de cima à esquerda
      glow(ctx, w * 0.22, h * 0.08, m * 0.9, 'rgba(255,170,80,', 0.13);
      glow(ctx, cx, cy, m * 0.55, 'rgba(120,70,40,', 0.18);

      // mostrador (só a coroa e os numerais), solto atrás de tudo
      {
        const [dx, dy] = at(0.02, 0.0);
        const R = m * 0.43;
        ctx.save(); ctx.translate(dx, dy);
        ctx.strokeStyle = 'rgba(200,170,110,0.28)'; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(0, 0, R, 0, TAU); ctx.stroke();
        ctx.setLineDash([2, 6]); ctx.beginPath(); ctx.arc(0, 0, R * 0.84, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
        const RO = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
        ctx.font = `italic ${Math.max(10, m * 0.04)}px Georgia, serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = 'rgba(214,184,120,0.5)';
        RO.forEach((s, i) => { const a = (i / 12) * TAU - Math.PI / 2; ctx.fillText(s, Math.cos(a) * R * 0.92, Math.sin(a) * R * 0.92); });
        for (let i = 0; i < 60; i += 1) {
          const a = (i / 60) * TAU;
          const l = i % 5 === 0 ? 0.05 : 0.022;
          ctx.strokeStyle = 'rgba(214,184,120,0.3)';
          ctx.beginPath(); ctx.moveTo(Math.cos(a) * R * (1 - l), Math.sin(a) * R * (1 - l)); ctx.lineTo(Math.cos(a) * R, Math.sin(a) * R); ctx.stroke();
        }
        ctx.restore();
      }

      // linhas de explosão: tracejados do eixo até cada peça
      const parts = [
        { x: 0.0, y: 0.0, label: 'Ensaios' },
        { x: 0.3, y: -0.24, label: 'Notas' },
        { x: -0.3, y: 0.24, label: 'Leituras' },
        { x: 0.26, y: 0.3, label: 'Metadados' },
        { x: -0.28, y: -0.26, label: 'Taxonomia' },
      ];
      ctx.setLineDash([3, 5]); ctx.strokeStyle = 'rgba(214,180,110,0.22)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(...at(-0.46, 0.46)); ctx.lineTo(...at(0.46, -0.46)); ctx.stroke();
      for (const p of parts) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(...at(p.x, p.y)); ctx.stroke(); }
      ctx.setLineDash([]);

      // roda principal
      const rot = t * 0.12;
      let [px, py] = at(parts[0].x, parts[0].y);
      drawGear(ctx, px, py, m * 0.27, 28, rot, { spokes: 6 });
      // pares de engrenagens
      [px, py] = at(parts[1].x, parts[1].y);
      drawGear(ctx, px, py, m * 0.15, 16, -rot * (28 / 16) + 0.2, { spokes: 5, hi: '#7a6a52', edge: 'rgba(200,190,170,0.7)' });
      [px, py] = at(parts[2].x, parts[2].y);
      drawGear(ctx, px, py, m * 0.12, 12, -rot * (28 / 12) + 0.4, { spokes: 4 });
      // roda de escape, em passos (tique-taque)
      [px, py] = at(parts[3].x, parts[3].y);
      const tick = Math.floor(t * 2);
      const frac = t * 2 - tick;
      const step = (tick + smooth(0, 0.18, frac)) * (TAU / 15);
      drawGear(ctx, px, py, m * 0.1, 15, step, { spokes: 5, hi: '#9a7a44' });
      // âncora oscilando sobre a roda de escape
      ctx.save(); ctx.translate(px, py - m * 0.12);
      ctx.rotate((tick % 2 ? 1 : -1) * 0.22 * (1 - Math.exp(-frac * 9)) + (tick % 2 ? -1 : 1) * 0.22 * Math.exp(-frac * 9));
      ctx.strokeStyle = 'rgba(214,180,110,0.9)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-m * 0.07, m * 0.03); ctx.lineTo(0, -m * 0.02); ctx.lineTo(m * 0.07, m * 0.03); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -m * 0.02); ctx.lineTo(0, -m * 0.09); ctx.stroke();
      ctx.restore();
      // balanço com mola espiral
      [px, py] = at(parts[4].x, parts[4].y);
      {
        const ba = Math.sin(t * Math.PI * 1.0) * 0.9;
        ctx.save(); ctx.translate(px, py); ctx.rotate(ba);
        const br = m * 0.12;
        ctx.strokeStyle = 'rgba(226,194,120,0.85)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, br, 0, TAU); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-br, 0); ctx.lineTo(br, 0); ctx.moveTo(0, -br); ctx.lineTo(0, br); ctx.stroke();
        for (let i = 0; i < 4; i += 1) { const a = (i / 4) * TAU + Math.PI / 4; ctx.fillStyle = '#e8c984'; ctx.beginPath(); ctx.arc(Math.cos(a) * br, Math.sin(a) * br, 3.2, 0, TAU); ctx.fill(); }
        ctx.strokeStyle = 'rgba(214,190,140,0.55)'; ctx.lineWidth = 1;
        ctx.beginPath();
        for (let k = 0; k <= 140; k += 1) { const aa = (k / 140) * TAU * 5; const rr = br * 0.15 + (k / 140) * br * 0.7 * (1 + 0.08 * Math.sin(ba * 2)); ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); }
        ctx.stroke();
        ctx.restore();
      }
      // ponteiros soltos: o das horas e o dos minutos, andando para trás
      {
        const [hx, hy] = at(0.1, -0.42);
        ctx.save(); ctx.translate(hx, hy);
        const hand = (ang, len, wd) => {
          ctx.save(); ctx.rotate(ang);
          ctx.fillStyle = 'rgba(224,194,124,0.88)'; ctx.strokeStyle = 'rgba(40,28,14,0.8)';
          ctx.beginPath(); ctx.moveTo(-wd, 0); ctx.lineTo(0, -len); ctx.lineTo(wd, 0); ctx.lineTo(0, m * 0.03); ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, wd * 1.2, 0, TAU); ctx.fill();
          ctx.restore();
        };
        hand(-t * 0.04 + 0.6, m * 0.1, m * 0.016);
        hand(-t * 0.5 + 2.2, m * 0.15, m * 0.011);
        ctx.restore();
      }
      // parafusos soltos
      for (const s of st.screws) {
        const a = s.a + Math.sin(t * 0.2 + s.d * 9) * 0.08;
        const sx = cx + Math.cos(a) * s.d * m * breathe * 1.05;
        const sy = cy + Math.sin(a) * s.d * m * breathe * 1.05;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(s.rot + t * 0.1);
        ctx.fillStyle = '#6e5a3a'; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, TAU); ctx.fill();
        ctx.strokeStyle = 'rgba(20,12,6,0.9)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-3.2, 0); ctx.lineTo(3.2, 0); ctx.stroke();
        ctx.restore();
      }
      // rótulos de projeto (gravados em letra miúda)
      ctx.font = `10.5px "Portfolio Typewriter", ui-monospace, monospace`;
      ctx.fillStyle = 'rgba(224,196,132,0.62)'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      for (const p of parts) { const [lx, ly] = at(p.x, p.y); ctx.fillText(architectureLabel(p.label), lx + m * 0.09, ly + m * 0.2 > h - 8 ? ly - m * 0.1 : ly + m * 0.2); }
      // poeira na luz
      ctx.globalCompositeOperation = 'lighter';
      for (const d of st.motes) {
        const y = ((d.y - t * d.sp) % 1 + 1) % 1;
        const x = d.x + Math.sin(t * 0.3 + d.p) * 0.02;
        ctx.fillStyle = `rgba(255,214,150,${0.15 + 0.3 * Math.abs(Math.sin(t * 0.7 + d.p))})`;
        ctx.beginPath(); ctx.arc(x * w, y * h, d.s, 0, TAU); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
      // vinheta sombria
      const vg = ctx.createRadialGradient(cx, cy, m * 0.3, cx, cy, Math.hypot(w, h) * 0.55);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.6)');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, w, h);
    },
  };

  // ======================================================================================================
  // Laboratório — colisor: feixes de neutrinos em sentidos opostos, detectores e eventos de colisão
  // ======================================================================================================
  const HUBS = [{ a: 0, name: 'CMS' }, { a: Math.PI / 2, name: 'ALICE' }, { a: Math.PI, name: 'ATLAS' }, { a: Math.PI * 1.5, name: 'LHCb' }];
  const collider = {
    still: 1.3,
    init(c) {
      const r = rngFrom(131);
      c.st.dust = Array.from({ length: 70 }, () => ({ x: r(), y: r(), s: 0.4 + r() * 1.1, p: r() * TAU }));
    },
    draw(c, t) {
      const { ctx, w, h, st } = c;
      const narrow = w < 720;
      let cy = h * 0.5;
      if (typeof c.top === 'number') cy = clamp(window.innerHeight * 0.5 - c.top, h * 0.06, h * 0.94);
      if (c.frozen) cy = Math.min(h * 0.3, 520);
      const cx = w * 0.5;
      const rx = Math.min(w * (narrow ? 0.46 : 0.44), 720);
      const ry = rx * (narrow ? 0.7 : 0.34);
      const rot = -0.04;
      const P = (a, k = 1) => {
        const x = Math.cos(a) * rx * k;
        const y = Math.sin(a) * ry * k;
        return [cx + x * Math.cos(rot) - y * Math.sin(rot), cy + x * Math.sin(rot) + y * Math.cos(rot)];
      };
      // retícula de engenharia
      ctx.strokeStyle = 'rgba(120,170,255,0.05)'; ctx.lineWidth = 1;
      ctx.beginPath();
      const g = 56;
      for (let x = (cx % g); x < w; x += g) { ctx.moveTo(x, 0); ctx.lineTo(x, h); }
      const y0 = cy % g;
      for (let y = y0; y < h; y += g) { ctx.moveTo(0, y); ctx.lineTo(w, y); }
      ctx.stroke();
      // anéis: túnel principal, tubo dos feixes e anel injetor (SPS)
      const ring = (k, a, lw) => { ctx.strokeStyle = a; ctx.lineWidth = lw; ctx.beginPath(); for (let i = 0; i <= 160; i += 1) { const [x, y] = P((i / 160) * TAU, k); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); } ctx.stroke(); };
      ring(1.03, 'rgba(110,150,230,0.35)', 1.2);
      ring(0.97, 'rgba(110,150,230,0.35)', 1.2);
      ring(1.0, 'rgba(160,200,255,0.16)', 6);
      ring(0.38, 'rgba(110,150,230,0.22)', 1);
      // ímãs dipolo
      for (let i = 0; i < 96; i += 1) {
        const a = (i / 96) * TAU;
        const [x1, y1] = P(a, 0.985);
        const [x2, y2] = P(a, 1.015);
        ctx.strokeStyle = i % 8 === 0 ? 'rgba(150,200,255,0.7)' : 'rgba(110,150,230,0.4)'; ctx.lineWidth = i % 8 === 0 ? 3 : 1.6;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'lighter';
      // feixes: dois trens de pacotes em sentidos opostos
      for (const dir of [1, -1]) {
        const col = dir > 0 ? '90,220,255' : '255,150,90';
        const rad = dir > 0 ? 1.0 : 1.0;
        for (let i = 0; i < 44; i += 1) {
          const a = dir * (t * 0.55) + (i / 44) * TAU;
          const [x, y] = P(a, rad + dir * 0.006);
          const [xt, yt] = P(a - dir * 0.06, rad + dir * 0.006);
          const gr = ctx.createLinearGradient(x, y, xt, yt);
          gr.addColorStop(0, `rgba(${col},0.95)`); gr.addColorStop(1, `rgba(${col},0)`);
          ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(xt, yt); ctx.stroke();
          if (i % 4 === 0) glow(ctx, x, y, 9, `rgba(${col},`, 0.8);
        }
      }
      // detectores nos quatro pontos de colisão
      const EV = 2.4;
      const e = Math.floor(t / EV);
      const u = (t - e * EV) / 1.9;
      HUBS.forEach((hub, hi) => {
        const [hx, hy] = P(hub.a);
        const active = e % 4 === hi && u < 1;
        glow(ctx, hx, hy, 46, 'rgba(120,170,255,', 0.18 + (active ? 0.5 * (1 - u) : 0));
        for (let k = 1; k <= 4; k += 1) {
          ctx.strokeStyle = `rgba(150,190,255,${0.3 - k * 0.04})`; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.arc(hx, hy, 8 + k * 9, 0, TAU); ctx.stroke();
        }
        ctx.font = '11px "Portfolio Typewriter", ui-monospace, monospace';
        ctx.fillStyle = 'rgba(190,215,255,0.7)'; ctx.textAlign = 'center';
        ctx.fillText(hub.name, hx, hy + (hub.a === Math.PI * 1.5 ? -56 : 62));
        if (!active) return;
        // evento: clarão, trajetórias helicoidais e torres de calorímetro
        const rr = rngFrom(e * 7919 + 13);
        glow(ctx, hx, hy, 140 * (1 - u * 0.4), 'rgba(255,255,255,', 0.9 * Math.pow(1 - u, 2) * smooth(0, 0.06, u));
        const nTr = 34;
        for (let k = 0; k < nTr; k += 1) {
          const a0 = rr() * TAU;
          const cv = (rr() - 0.5) * 2.4;
          const L = 36 + rr() * 90;
          const pt = rr() < 0.3 ? '255,200,120' : rr() < 0.5 ? '255,120,170' : '140,220,255';
          const reach = clamp(u * 1.5 - rr() * 0.2, 0, 1);
          ctx.strokeStyle = `rgba(${pt},${0.9 * (1 - u)})`; ctx.lineWidth = 1.3;
          ctx.beginPath();
          let x = hx; let y = hy; let phi = a0;
          ctx.moveTo(x, y);
          const steps = 28;
          for (let s = 0; s < steps * reach; s += 1) { x += Math.cos(phi) * (L / steps) * 1.1; y += Math.sin(phi) * (L / steps) * 1.1; phi += cv / steps * 3; ctx.lineTo(x, y); }
          ctx.stroke();
          if (reach > 0.95 && k % 3 === 0) { ctx.fillStyle = `rgba(${pt},${0.8 * (1 - u)})`; ctx.fillRect(x - 2, y - 2, 4, 4); }
        }
        // calorímetro: segmentos de anel acesos
        for (let k = 0; k < 6; k += 1) {
          const a0 = rr() * TAU; const span = 0.25 + rr() * 0.5;
          ctx.strokeStyle = `rgba(255,${150 + (k * 20) % 90},90,${0.75 * (1 - u) * smooth(0.1, 0.35, u)})`; ctx.lineWidth = 6;
          ctx.beginPath(); ctx.arc(hx, hy, 52, a0, a0 + span); ctx.stroke();
        }
        ctx.font = '11px "Portfolio Typewriter", ui-monospace, monospace';
        ctx.fillStyle = `rgba(255,236,200,${0.85 * (1 - u)})`; ctx.textAlign = 'left';
        ctx.fillText(`ν + ν̄ → X   evento ${String(417 + e).padStart(5, '0')}`, hx + 70, hy - 22);
        ctx.fillText('√s = 13,6 TeV', hx + 70, hy - 8);
      });
      // neutrinos fantasma: atravessam tudo, em linha reta
      for (let k = 0; k < 5; k += 1) {
        const P0 = 4.1 + k * 1.3;
        const tt = t + k * 2.3;
        const cyc = Math.floor(tt / P0);
        const uu = (tt / P0) % 1;
        if (uu > 0.3) continue;
        const rr = rngFrom(k * 311 + cyc * 29 + 7);
        const ang = rr() * Math.PI;
        const x0 = rr() * w; const y0 = rr() * h;
        const len = Math.hypot(w, h) * 0.9 * (uu / 0.3);
        const x1 = x0 + Math.cos(ang) * len; const y1 = y0 + Math.sin(ang) * len;
        const gr = ctx.createLinearGradient(x0, y0, x1, y1);
        gr.addColorStop(0, 'rgba(200,225,255,0)'); gr.addColorStop(1, `rgba(200,225,255,${0.55 * Math.sin((uu / 0.3) * Math.PI)})`);
        ctx.strokeStyle = gr; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
        glow(ctx, x1, y1, 7, 'rgba(210,230,255,', 0.7 * Math.sin((uu / 0.3) * Math.PI));
      }
      ctx.globalCompositeOperation = 'source-over';
      // poeira no túnel
      for (const d of st.dust) {
        ctx.fillStyle = `rgba(170,200,255,${0.15 + 0.25 * Math.abs(Math.sin(t * 0.6 + d.p))})`;
        ctx.beginPath(); ctx.arc(d.x * w, d.y * h, d.s, 0, TAU); ctx.fill();
      }
      ctx.textAlign = 'left';
    },
  };

  // ======================================================================================================
  // Laboratório — RHEA e Praxis
  // Ambas são funções puras do tempo (sem estado de partículas): o quadro estático de prefers-reduced-motion
  // e a animação são a mesma cena, e pausar/retomar nunca desincroniza nada.
  // ======================================================================================================
  const hash2 = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const easeIO = (u) => { const k = clamp(u, 0, 1); return k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2; };
  const qbez = (p0, p1, p2, u) => { const k = 1 - u; return [k * k * p0[0] + 2 * k * u * p1[0] + u * u * p2[0], k * k * p0[1] + 2 * k * u * p1[1] + u * u * p2[1]]; };
  const sparkle = (ctx, x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
  };
  const roundedRect = (ctx, x, y, w, h, r) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  // ======================================================================================================
  // Camadas de RHEA e Praxis
  //   - radiação cósmica de fundo em micro-ondas (CMB): mapa de anisotropia de temperatura que respira
  //     (ondas acústicas estacionárias, granulado que evolui devagar e anéis de oscilação acústica);
  //   - palavras que se condensam de subpartículas até o estado sólido pleno e voltam a se dissolver.
  // As duas são funções fechadas do tempo (sem estado acumulado): o quadro de movimento reduzido mostra a
  // palavra já sólida e renderAt() é determinístico.
  // ======================================================================================================
  const CMB_COLS = 88;
  const CMB_PAL = {
    rhea: { cold: [26, 112, 140], mid: [14, 50, 42], hot: [214, 178, 92], a: 0.4 },
    praxis: { cold: [70, 58, 190], mid: [28, 14, 56], hot: [240, 156, 218], a: 0.5 },
  };
  const valueNoise = (cols, rows, gx, gy, seed) => {
    const r = rngFrom(seed);
    const grid = Array.from({ length: (gx + 2) * (gy + 2) }, () => r() * 2 - 1);
    const out = new Float32Array(cols * rows);
    for (let j = 0; j < rows; j++) {
      const fy = (j / rows) * gy;
      const y0 = Math.floor(fy);
      const ty = smooth(0, 1, fy - y0);
      for (let i = 0; i < cols; i++) {
        const fx = (i / cols) * gx;
        const x0 = Math.floor(fx);
        const tx = smooth(0, 1, fx - x0);
        const a = grid[y0 * (gx + 2) + x0];
        const b = grid[y0 * (gx + 2) + x0 + 1];
        const cc = grid[(y0 + 1) * (gx + 2) + x0];
        const d = grid[(y0 + 1) * (gx + 2) + x0 + 1];
        out[j * cols + i] = lerp(lerp(a, b, tx), lerp(cc, d, tx), ty);
      }
    }
    return out;
  };
  const cmbInit = (c, seed, ox, oy) => {
    const { w, h } = c;
    const cols = CMB_COLS;
    const rows = Math.max(20, Math.round((cols * h) / w));
    const n = cols * rows;
    const aspect = h / w;
    const r = rngFrom(seed);
    const off = document.createElement('canvas');
    off.width = cols;
    off.height = rows;
    const octx = off.getContext('2d');
    if (!octx) return;
    const modes = Array.from({ length: 6 }, () => {
      const k = 9 + r() * 22;
      const ang = r() * TAU;
      const kx = Math.cos(ang) * k;
      const ky = Math.sin(ang) * k;
      const ph = r() * TAU;
      const basis = new Float32Array(n);
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) basis[j * cols + i] = Math.cos(kx * (i / cols) + ky * (j / rows) * aspect + ph);
      }
      return { basis, a: 1 / (1 + (k / 18) ** 2), w: (0.34 + 0.5 * (k / 31)) * (0.9 + r() * 0.2), p: r() * TAU };
    });
    const dist = new Float32Array(n);
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) dist[j * cols + i] = Math.hypot(i / cols - ox, (j / rows - oy) * aspect);
    }
    c.st.cmb = {
      cols, rows, n, off, octx, img: octx.createImageData(cols, rows), modes, bases: modes.map((md) => md.basis), dist, at: -1,
      na: valueNoise(cols, rows, 17, Math.max(5, Math.round(17 * aspect)), seed + 1),
      nb: valueNoise(cols, rows, 17, Math.max(5, Math.round(17 * aspect)), seed + 2),
    };
  };
  const cmbDraw = (c, key, t) => {
    const m = c.st.cmb;
    if (!m) return;
    if (m.at < 0 || Math.abs(t - m.at) > 0.09) {
      m.at = t;
      const pal = CMB_PAL[key];
      const amps = m.modes.map((md) => md.a * Math.cos(md.w * t + md.p));
      const bases = m.bases;
      const th = t * 0.1;
      const ca = Math.cos(th) * 0.5;
      const sb = Math.sin(th) * 0.5;
      const reach = 1.15;
      const r1 = (t * 0.05) % reach;
      const r2 = (t * 0.05 + reach / 2) % reach;
      const f1 = 1.15 * (1 - r1 / reach);
      const f2 = 1.15 * (1 - r2 / reach);
      const data = m.img.data;
      const [cr, cg, cb] = pal.cold;
      const [mr, mg, mb] = pal.mid;
      const [hr, hg, hb] = pal.hot;
      for (let p = 0; p < m.n; p++) {
        let v = m.na[p] * ca + m.nb[p] * sb;
        for (let k = 0; k < amps.length; k++) v += amps[k] * bases[k][p];
        const d = m.dist[p];
        const u1 = (d - r1) / 0.06;
        const u2 = (d - r2) / 0.06;
        v += f1 * u1 * Math.exp(-u1 * u1) + f2 * u2 * Math.exp(-u2 * u2);
        v = clamp(v / 1.5, -1, 1);
        const av = Math.abs(v);
        const q = p * 4;
        const cold = v < 0;
        data[q] = mr + ((cold ? cr : hr) - mr) * av;
        data[q + 1] = mg + ((cold ? cg : hg) - mg) * av;
        data[q + 2] = mb + ((cold ? cb : hb) - mb) * av;
        data[q + 3] = (0.05 + 0.75 * av ** 0.85) * pal.a * 255;
      }
      m.octx.putImageData(m.img, 0, 0);
    }
    c.ctx.imageSmoothingEnabled = true;
    c.ctx.drawImage(m.off, 0, 0, c.w, c.h);
  };

  // Raio do aglomerado atômico inicial, em fração do tamanho da palavra (a RCFM de fundo não muda).
  const ATOM_SPREAD = 0.1;
  const WORD_PERIOD = 10.4;
  const W_COND = 2.6;
  const W_SOLID = 3.2;
  const W_DISS = 2.0;
  const WORD_SETS = {
    rhea: { 'pt-BR': ['OLYMPUS', 'Drive', 'MCP', 'sua pasta'], en: ['OLYMPUS', 'Drive', 'MCP', 'your folder'] },
    praxis: { 'pt-BR': ['PRAXIS', 'prepara', 'você revisa', 'você envia'], en: ['PRAXIS', 'prepares', 'you review', 'you send'] },
  };
  const WORD_INK = {
    rhea: { dust: '255,228,146', a: '#fff0bf', b: '#e9c75b', line: '255,226,140' },
    praxis: { dust: '208,162,255', a: '#fff1c4', b: '#c79bff', line: '224,190,255' },
  };
  const GLYPH_W = 240;
  const GLYPH_H = 96;
  const GLYPH_FONT = (px) => `800 ${px}px Georgia, 'Times New Roman', serif`;
  const glyphCache = new Map();
  const glyphPoints = (text) => {
    const hit = glyphCache.get(text);
    if (hit) return hit;
    const cv = document.createElement('canvas');
    cv.width = GLYPH_W;
    cv.height = GLYPH_H;
    const g = cv.getContext('2d', { willReadFrequently: true });
    const pts = [];
    let fs = 80;
    if (g) {
      g.font = GLYPH_FONT(80);
      fs = Math.min(84, (80 * GLYPH_W * 0.92) / Math.max(1, g.measureText(text).width));
      g.font = GLYPH_FONT(fs);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = '#000';
      g.fillText(text, GLYPH_W / 2, GLYPH_H / 2);
      let data = null;
      try { data = g.getImageData(0, 0, GLYPH_W, GLYPH_H).data; } catch { data = null; }
      if (data) {
        for (let y = 1; y < GLYPH_H; y += 2) {
          for (let x = 1; x < GLYPH_W; x += 2) {
            if (data[(y * GLYPH_W + x) * 4 + 3] > 140) pts.push([(x - GLYPH_W / 2) / GLYPH_W, (y - GLYPH_H / 2) / GLYPH_W]);
          }
        }
      }
    }
    const r = rngFrom(text.length * 977 + text.charCodeAt(0));
    for (let i = pts.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1));
      [pts[i], pts[j]] = [pts[j], pts[i]];
    }
    const n = Math.min(pts.length, 560);
    const p = new Float32Array(n * 2);
    const s = new Float32Array(n * 8);
    for (let i = 0; i < n; i++) {
      p[i * 2] = pts[i][0];
      p[i * 2 + 1] = pts[i][1];
      const a = r() * TAU;
      const rad = 0.28 + Math.sqrt(r()) * 0.62;
      s[i * 8] = Math.cos(a) * rad;
      s[i * 8 + 1] = Math.sin(a) * rad * 0.5;
      s[i * 8 + 2] = r() * TAU;
      s[i * 8 + 3] = 0.6 + r() * 1.8;
      s[i * 8 + 4] = r();
      s[i * 8 + 5] = r() * TAU;
      s[i * 8 + 6] = 0.18 + r() * 0.5;
      s[i * 8 + 7] = r() * TAU;
    }
    const out = { n, p, s, fs: fs / GLYPH_W };
    glyphCache.set(text, out);
    return out;
  };
  // Âncora das palavras: o painel direito, onde há espaço; no celular, a faixa do painel de baixo.
  const wordAnchor = (c, key) => {
    const { w, h } = c;
    if (w < 720) return { cx: w * 0.5, cy: h * 0.82, bw: w * 0.8, bh: h * 0.1 };
    return key === 'rhea'
      ? { cx: w * 0.806, cy: h * 0.485, bw: w * 0.34, bh: h * 0.17 }
      : { cx: w * 0.806, cy: h * 0.915, bw: w * 0.34, bh: h * 0.13 };
  };
  const wordsDraw = (c, key, t, shift) => {
    const { ctx } = c;
    const set = WORD_SETS[key][/^en/i.test(root.lang) ? 'en' : 'pt-BR'];
    const u = t + shift + WORD_PERIOD * set.length * 4;
    const ph = u % WORD_PERIOD;
    if (ph > W_COND + W_SOLID + W_DISS) return;
    const text = set[Math.floor(u / WORD_PERIOD) % set.length];
    const gp = glyphPoints(text);
    if (!gp.n) return;
    const { cx, cy, bw, bh } = wordAnchor(c, key);
    const sc = Math.min(bw, bh / (GLYPH_H / GLYPH_W));
    const ink = WORD_INK[key];
    const cond = clamp(ph / W_COND, 0, 1);
    const dv = clamp((ph - W_COND - W_SOLID) / W_DISS, 0, 1);
    const fadeIn = smooth(0, 0.35, ph);
    const solid = smooth(0.7, 1, cond) * (1 - smooth(0, 0.28, dv));
    const { p, s, n } = gp;
    ctx.fillStyle = `rgb(${ink.dust})`;
    for (let i = 0; i < n; i++) {
      const k = i * 8;
      const tx = cx + p[i * 2] * sc;
      const ty = cy + p[i * 2 + 1] * sc;
      let x;
      let y;
      let a;
      let size = 1.8;
      if (dv > 0) {
        const e = 1 - (1 - dv) * (1 - dv);
        x = tx + Math.cos(s[k + 5]) * s[k + 6] * sc * 1.6 * e;
        y = ty + Math.sin(s[k + 5]) * s[k + 6] * sc * 1.1 * e;
        a = 0.75 * (1 - dv) ** 1.4;
      } else {
        const ui = smooth(s[k + 4] * 0.45, s[k + 4] * 0.45 + 0.55, cond);
        // Átomos: no início o pó é um aglomerado microscópico (raio ~0,1 da letra); cada ponto cresce
        // até a posição da letra macroscópica conforme chega.
        const sx = cx + (s[k] * ATOM_SPREAD + Math.cos(t * s[k + 3] + s[k + 2]) * 0.01) * sc;
        const sy = cy + (s[k + 1] * ATOM_SPREAD + Math.sin(t * s[k + 3] * 0.8 + s[k + 2]) * 0.01) * sc;
        const shiver = 0.6 * ui * (1 - solid) * Math.sin(t * 9 + s[k + 7]);
        x = lerp(sx, tx, ui) + shiver;
        y = lerp(sy, ty, ui) + shiver;
        size = 0.8 + 1.2 * ui;
        a = (0.16 + 0.62 * ui) * fadeIn * (1 - 0.6 * solid);
      }
      if (a < 0.02) continue;
      ctx.globalAlpha = a;
      ctx.fillRect(x - size / 2, y - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
    if (solid > 0.01) {
      const px = gp.fs * sc;
      ctx.save();
      ctx.font = GLYPH_FONT(px);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const half = sc * 0.46;
      const g = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
      g.addColorStop(0, ink.a);
      g.addColorStop(1, ink.b);
      ctx.globalAlpha = 0.3 * solid;
      ctx.fillStyle = g;
      ctx.fillText(text, cx, cy);
      ctx.globalAlpha = 0.5 * solid;
      ctx.lineWidth = 1.1;
      ctx.strokeStyle = `rgb(${ink.line})`;
      ctx.strokeText(text, cx, cy);
      const sw = ((t * 0.22) % 1.5) - 0.25;
      const sh = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
      sh.addColorStop(clamp(sw - 0.12, 0, 1), 'rgba(255,255,255,0)');
      sh.addColorStop(clamp(sw, 0, 1), 'rgba(255,255,255,0.7)');
      sh.addColorStop(clamp(sw + 0.12, 0, 1), 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.22 * solid;
      ctx.fillStyle = sh;
      ctx.fillText(text, cx, cy);
      ctx.restore();
    }
  };

  // RHEA — três fontes (formas neutras, sem marcas de terceiros) mandam arquivos ao núcleo; cada chegada
  // acende uma onda na grade de lâmpadas (catalogação). Assistentes orbitam fora da pasta dedicada: só
  // o pedido que passa pelo portão MCP chega ao núcleo; os demais batem na fronteira, que só aparece no impacto.
  const RHEA_SOURCES = [{ x: 0.34, y: 0.035, shape: 0, off: 0.2 }, { x: 0.1, y: 0.965, shape: 1, off: 1.8 }, { x: 0.52, y: 0.965, shape: 2, off: 3.3 }];
  const RHEA_PERIOD = 4.8;
  const RHEA_TRAVEL = 2.5;
  const RHEA_ASSISTANTS = [
    { base: 2.2, swing: 0.3, w: 0.21, p: 0.4, period: 6.3, off: 0.8 },
    { base: 2.85, swing: 0.3, w: 0.17, p: 2.1, period: 7.1, off: 3.0 },
    { base: 3.45, swing: 0.28, w: 0.23, p: 4.0, period: 8.2, off: 5.1 },
  ];
  const rhea = {
    still: 3.4,
    init(c) {
      const { w, h, st } = c;
      const narrow = w < 720;
      st.core = narrow ? { x: w * 0.5, y: h * 0.74 } : { x: w * 0.806, y: h * 0.27 };
      st.rb = Math.min(w, h) * (narrow ? 0.2 : 0.33);
      cmbInit(c, 4101, narrow ? 0.5 : 0.806, narrow ? 0.74 : 0.27);
      const step = narrow ? 22 : 26;
      const rowH = step * 0.866;
      st.lamps = [];
      for (let j = 0, y = rowH * 0.5; y < h + rowH; j += 1, y += rowH) {
        for (let x = j % 2 ? step / 2 : 0; x < w + step; x += step) st.lamps.push(x, y, hash2(x, y));
      }
    },
    draw(c, t) {
      const { ctx, w, h, st } = c;
      const { core, rb } = st;
      cmbDraw(c, 'rhea', t);
      const reach = Math.max(w, h) * 0.55;
      const gate = [core.x - rb, core.y];
      const ripples = [];
      let flash = 0;
      RHEA_SOURCES.forEach((s) => {
        const cyc = (t + s.off) % RHEA_PERIOD;
        if (cyc >= RHEA_TRAVEL) {
          const age = cyc - RHEA_TRAVEL;
          ripples.push({ r: age * 150, a: Math.exp(-age / 1.5) });
          flash = Math.max(flash, Math.exp(-age / 0.5));
        }
      });
      // pedidos dos assistentes: calculados antes da grade para que o pedido aceito também acenda lâmpadas
      const asst = RHEA_ASSISTANTS.map((a) => {
        const ang = a.base + a.swing * Math.sin(t * a.w + a.p);
        const ra = rb * 1.55;
        const pos = [core.x + Math.cos(ang) * ra, core.y + Math.sin(ang) * ra];
        const u = t + a.off;
        const cyc = u % a.period;
        const n = Math.floor(u / a.period);
        return { pos, cyc, allowed: n % 2 === 0 };
      });
      asst.forEach((a) => {
        if (a.allowed && a.cyc > 1.1 && a.cyc < 3.2) {
          const age = a.cyc - 1.1;
          ripples.push({ r: age * 120, a: 0.8 * Math.exp(-age / 0.9) });
          flash = Math.max(flash, 0.8 * Math.exp(-age / 0.5));
        }
      });

      // grade de lâmpadas (o mesmo desenho do rosto da RHEA, em escala de cartão), agrupada por brilho
      const buckets = Array.from({ length: 8 }, () => []);
      const L = st.lamps;
      for (let i = 0; i < L.length; i += 3) {
        const x = L[i];
        const y = L[i + 1];
        const d = Math.hypot(x - core.x, y - core.y);
        let a = 0.085 + 0.1 * Math.exp(-(d * d) / (reach * reach * 0.5)) + 0.03 * Math.sin(t * 0.9 + L[i + 2] * TAU);
        for (const rp of ripples) { const e = d - rp.r; a += 0.62 * rp.a * Math.exp(-(e * e) / 2200); }
        buckets[clamp(Math.floor(a / 0.09), 0, 7)].push(x, y);
      }
      buckets.forEach((pts, b) => {
        if (!pts.length) return;
        const k = b / 7;
        ctx.globalAlpha = Math.min(0.95, 0.1 + b * 0.11);
        ctx.fillStyle = `rgb(${Math.round(lerp(120, 255, k))},${Math.round(lerp(190, 224, k))},${Math.round(lerp(150, 138, k))})`;
        const s = b >= 5 ? 3.2 : 2.2;
        for (let i = 0; i < pts.length; i += 2) ctx.fillRect(pts[i] - s / 2, pts[i + 1] - s / 2, s, s);
      });
      ctx.globalAlpha = 1;

      wordsDraw(c, 'rhea', t, 0);

      glow(ctx, core.x, core.y, rb * 1.15, 'rgba(255,224,138,', 0.08 + 0.12 * flash);

      // portão MCP: duas marcas na fronteira, sempre discretas
      ctx.strokeStyle = 'rgba(233,199,91,0.3)';
      ctx.lineWidth = 1.4;
      ctx.lineCap = 'round';
      [-1, 1].forEach((side) => {
        ctx.beginPath();
        ctx.arc(core.x, core.y, rb, Math.PI + side * 0.17, Math.PI + side * 0.3, side < 0);
        ctx.stroke();
      });

      // assistentes e pedidos
      asst.forEach((a) => {
        const [ax, ay] = a.pos;
        ctx.strokeStyle = 'rgba(241,232,210,0.38)';
        ctx.lineWidth = 1.1;
        ctx.beginPath(); ctx.arc(ax, ay, 5.5, 0, TAU); ctx.stroke();
        ctx.fillStyle = 'rgba(241,232,210,0.5)';
        ctx.beginPath(); ctx.arc(ax, ay, 1.4, 0, TAU); ctx.fill();
        const REQ = 1.3;
        if (a.cyc > REQ + 1.9) return;
        if (a.allowed) {
          const l1 = Math.hypot(gate[0] - ax, gate[1] - ay);
          const l2 = Math.hypot(core.x - gate[0], core.y - gate[1]);
          const head = easeIO(a.cyc / REQ) * (l1 + l2);
          const fade = a.cyc < REQ ? 1 : 1 - smooth(REQ + 0.5, REQ + 1.9, a.cyc);
          const pt = (d) => (d <= l1
            ? [ax + (gate[0] - ax) * (d / l1), ay + (gate[1] - ay) * (d / l1)]
            : [gate[0] + (core.x - gate[0]) * ((d - l1) / l2), gate[1] + (core.y - gate[1]) * ((d - l1) / l2)]);
          ctx.strokeStyle = `rgba(255,224,138,${0.55 * fade})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          if (head > l1) ctx.lineTo(gate[0], gate[1]);
          const [hx, hy] = pt(Math.min(head, l1 + l2));
          ctx.lineTo(hx, hy);
          ctx.stroke();
          glow(ctx, hx, hy, 9, 'rgba(255,224,138,', 0.5 * fade);
        } else {
          const dist = Math.hypot(core.x - ax, core.y - ay);
          const hitAt = clamp((dist - rb) / dist, 0, 1);
          const head = Math.min(easeIO(a.cyc / 0.9), hitAt);
          const hx = ax + (core.x - ax) * head;
          const hy = ay + (core.y - ay) * head;
          const since = a.cyc - 0.9 * 0.55;
          const fade = 1 - smooth(1.0, 2.2, a.cyc);
          ctx.strokeStyle = `rgba(241,232,210,${0.3 * fade})`;
          ctx.lineWidth = 1.1;
          ctx.setLineDash([3, 4]);
          ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
          ctx.setLineDash([]);
          if (since > 0) {
            // a fronteira só aparece no impacto: um arco pontilhado que se apaga
            const ia = Math.atan2(ay - core.y, ax - core.x);
            const al = Math.exp(-since / 0.7);
            ctx.strokeStyle = `rgba(255,190,120,${0.7 * al})`;
            ctx.lineWidth = 1.6;
            ctx.setLineDash([2, 5]);
            ctx.beginPath(); ctx.arc(core.x, core.y, rb, ia - 0.6, ia + 0.6); ctx.stroke();
            ctx.setLineDash([]);
            for (let k = 0; k < 5; k++) {
              const sa = ia + (k - 2) * 0.22;
              const sr = rb + 4 + since * (18 + k * 3);
              ctx.fillStyle = `rgba(255,200,140,${0.6 * al})`;
              ctx.fillRect(core.x + Math.cos(sa) * sr - 1, core.y + Math.sin(sa) * sr - 1, 2, 2);
            }
          }
        }
      });

      // fontes e arquivos a caminho do núcleo
      RHEA_SOURCES.forEach((s) => {
        const sx = s.x * w;
        const sy = s.y * h;
        const cyc = (t + s.off) % RHEA_PERIOD;
        const near = cyc < 0.5 ? 1 - cyc / 0.5 : 0;
        ctx.strokeStyle = `rgba(241,232,210,${0.3 + 0.35 * near})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        if (s.shape === 0) ctx.arc(sx, sy, 5, 0, TAU);
        else if (s.shape === 1) { ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 6, sy); ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 6, sy); ctx.closePath(); }
        else { ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 5.5, sy + 4); ctx.lineTo(sx - 5.5, sy + 4); ctx.closePath(); }
        ctx.stroke();
        if (cyc >= RHEA_TRAVEL) return;
        const p0 = [sx, sy];
        const p1 = [sx + (core.x - sx) * 0.7, sy + (core.y - sy) * 0.06];
        const p2 = [core.x, core.y];
        const u = easeIO(cyc / RHEA_TRAVEL);
        for (let k = 5; k >= 0; k--) {
          const uu = Math.max(0, u - k * 0.022);
          const [x, y] = qbez(p0, p1, p2, uu);
          const [x2, y2] = qbez(p0, p1, p2, Math.min(1, uu + 0.01));
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate(Math.atan2(y2 - y, x2 - x));
          ctx.globalAlpha = (k === 0 ? 0.85 : 0.5 - k * 0.07) * (1 - smooth(0.9, 1, u));
          ctx.fillStyle = k === 0 ? '#ffe9a8' : '#e9c75b';
          ctx.fillRect(-4, -2.6, 8, 5.2);
          ctx.restore();
        }
        const [hx, hy] = qbez(p0, p1, p2, u);
        glow(ctx, hx, hy, 11, 'rgba(255,224,138,', 0.32 * (1 - smooth(0.9, 1, u)));
      });

      veil(c, 0.6, 0.5);
    },
  };

  // Praxis — vagas (cartões) passam por uma linha de leitura; as que combinam viram rascunho e são
  // absorvidas pelo selo ("prepara", depois "revisa"). O terceiro ponto ("envia") nunca se acende sozinho:
  // só responde quando uma pessoa aponta ou foca o cartão. É só reação visual; a cena não envia nada.
  const PX_LANES = [0.12, 0.37, 0.63, 0.88];
  const PX_SPEED = [34, 46, 28, 40];
  const PX_OFFSET = [0, 330, 140, 520];
  const PX_FLIGHT = 1.4;
  const praxis = {
    still: 6.2,
    init(c) {
      const { w, h, st } = c;
      const narrow = w < 720;
      st.xs = narrow ? w * 0.5 : w * 0.61;
      st.core = narrow ? { x: w * 0.5, y: h * 0.72 } : { x: w * 0.806, y: h * 0.29 };
      st.cw = narrow ? 52 : 66;
      st.ch = narrow ? 32 : 40;
      st.slots = 4;
      st.loop = Math.ceil((w + st.cw * 2 + 40) / st.slots) * st.slots;
      st.ringR = narrow ? 66 : 84;
      st.send = 0;
      cmbInit(c, 5207, narrow ? 0.5 : 0.806, narrow ? 0.72 : 0.29);
      const r = rngFrom(23);
      st.stars = Array.from({ length: narrow ? 9 : 16 }, () => ({ x: r() * w, y: r() * h, s: 2 + r() * 3.2, f: 0.5 + r() * 0.9, p: r() * TAU, gold: r() < 0.4 }));
    },
    draw(c, t, dt) {
      const { ctx, w, h, st } = c;
      const { core, xs, cw, ch, loop, slots, ringR } = st;
      const gap = loop / slots;
      const hovering = c.pointer.on || c.host.matches(':focus-within');
      st.send += ((hovering ? 1 : 0) - st.send) * Math.min(1, (dt || 0.016) * 3.2);
      const send = c.reduced ? 0 : st.send;

      cmbDraw(c, 'praxis', t);
      wordsDraw(c, 'praxis', t, -2.6);

      st.stars.forEach((s) => {
        ctx.fillStyle = s.gold ? 'rgba(233,199,91,' + (0.12 + 0.2 * Math.abs(Math.sin(t * s.f + s.p))) + ')' : 'rgba(190,150,255,' + (0.1 + 0.2 * Math.abs(Math.sin(t * s.f + s.p))) + ')';
        sparkle(ctx, s.x, s.y, s.s);
        ctx.fill();
      });

      // linha de leitura
      const lg = ctx.createLinearGradient(0, 0, 0, h);
      lg.addColorStop(0, 'rgba(168,85,247,0)');
      lg.addColorStop(0.5, 'rgba(168,85,247,0.34)');
      lg.addColorStop(1, 'rgba(168,85,247,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(xs - 0.5, 0, 1, h);
      glow(ctx, xs, h * (0.5 + 0.4 * Math.sin(t * 0.45)), 48, 'rgba(200,140,255,', 0.15);

      // cartões de vaga
      let n1 = 0;
      let n2 = 0;
      const lineAt = (x, y, wd, a) => { ctx.fillStyle = `rgba(255,255,255,${a})`; ctx.fillRect(x, y, wd, 2); };
      PX_LANES.forEach((ly, i) => {
        const v = PX_SPEED[i];
        const y = ly * h;
        for (let j = 0; j < slots; j++) {
          const ph = v * t + PX_OFFSET[i] + j * gap;
          const idx = Math.floor(ph / loop);
          const x = -cw + (ph - idx * loop);
          const cx = x + cw / 2;
          const match = hash2(i * 13 + j, idx) > 0.4;
          if (cx < xs) {
            const near = smooth(xs - 70, xs, cx);
            ctx.strokeStyle = `rgba(190,160,255,${0.11 + 0.24 * near})`;
            ctx.lineWidth = 1;
            roundedRect(ctx, x, y - ch / 2, cw, ch, 6);
            ctx.stroke();
            lineAt(x + 8, y - 8, cw * 0.62, 0.07 + 0.11 * near);
            lineAt(x + 8, y + 1, cw * 0.4, 0.05 + 0.08 * near);
            continue;
          }
          const tau = (cx - xs) / v;
          if (!match) {
            const al = 0.35 * (1 - smooth(0, 90, cx - xs));
            if (al < 0.01) continue;
            ctx.strokeStyle = `rgba(190,160,255,${al})`;
            ctx.lineWidth = 1;
            roundedRect(ctx, x, y - ch / 2, cw, ch, 6);
            ctx.stroke();
            ctx.fillStyle = `rgba(255,255,255,${al * 0.5})`;
            ctx.fillRect(x + 8, y - 8, cw * 0.62, 2);
            ctx.fillRect(x + 6, y - 1, cw - 12, 1);
            continue;
          }
          if (tau < PX_FLIGHT) {
            const u = easeIO(tau / PX_FLIGHT);
            const [fx, fy] = qbez([xs, y], [xs + (core.x - xs) * 0.4, y], [core.x, core.y], u);
            const s = 1 - 0.72 * u;
            const al = 1 - 0.9 * smooth(0.82, 1, u);
            ctx.save();
            ctx.translate(fx, fy);
            ctx.scale(s, s);
            ctx.strokeStyle = `rgba(233,199,91,${0.9 * al})`;
            ctx.fillStyle = `rgba(122,18,196,${0.35 * al})`;
            ctx.lineWidth = 1.3 / s;
            roundedRect(ctx, -cw / 2, -ch / 2, cw, ch, 6);
            ctx.fill();
            ctx.stroke();
            lineAt(-cw / 2 + 8, -8, cw * 0.62, 0.55 * al);
            lineAt(-cw / 2 + 8, 1, cw * 0.4, 0.4 * al);
            ctx.restore();
            glow(ctx, fx, fy, 16, 'rgba(233,199,91,', 0.18 * al);
          } else if (tau < PX_FLIGHT + 4) {
            const a = tau - PX_FLIGHT;
            n1 = Math.max(n1, Math.exp(-a / 1.1));
            n2 = Math.max(n2, smooth(0.7, 1.0, a) * Math.exp(-(a - 0.7) / 1.4));
          }
        }
      });

      // selo: halo, anel e os três pontos (prepara, revisa, envia)
      glow(ctx, core.x, core.y, ringR * 1.8, 'rgba(122,18,196,', 0.26 + 0.14 * n1);
      ctx.strokeStyle = 'rgba(233,199,91,0.22)';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([2, 6]);
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(core.x, core.y, ringR, 0, TAU); ctx.stroke();
      ctx.setLineDash([]);
      const nodeAt = (a) => [core.x + Math.cos(a) * ringR, core.y + Math.sin(a) * ringR];
      const [n1x, n1y] = nodeAt(-Math.PI / 2);
      const [n2x, n2y] = nodeAt(Math.PI / 6);
      const [n3x, n3y] = nodeAt((5 * Math.PI) / 6);
      glow(ctx, n1x, n1y, 20, 'rgba(168,85,247,', 0.5 * n1);
      ctx.fillStyle = `rgba(190,120,255,${0.3 + 0.7 * n1})`;
      ctx.beginPath(); ctx.arc(n1x, n1y, 4.5, 0, TAU); ctx.fill();
      glow(ctx, n2x, n2y, 20, 'rgba(233,199,91,', 0.5 * n2);
      ctx.fillStyle = `rgba(233,199,91,${0.26 + 0.74 * n2})`;
      ctx.beginPath(); ctx.arc(n2x, n2y, 4.5, 0, TAU); ctx.fill();
      // "envia": espera por uma pessoa
      ctx.strokeStyle = `rgba(255,255,255,${0.32 + 0.14 * Math.sin(t * 1.6) + 0.4 * send})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(n3x, n3y, 5.5 + 1.2 * Math.sin(t * 1.6) * (1 - send), 0, TAU); ctx.stroke();
      if (send > 0.03) {
        glow(ctx, n3x, n3y, 18 + 26 * send, 'rgba(255,255,255,', 0.28 * send);
        ctx.fillStyle = `rgba(255,255,255,${send})`;
        ctx.beginPath(); ctx.arc(n3x, n3y, 5.5, 0, TAU); ctx.fill();
        ctx.strokeStyle = `rgba(58,10,100,${send})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(n3x - 2.6, n3y + 0.2);
        ctx.lineTo(n3x - 0.7, n3y + 2.2);
        ctx.lineTo(n3x + 2.8, n3y - 2);
        ctx.stroke();
        for (let k = 0; k < 4; k++) {
          const a = (k / 4) * TAU + 0.6;
          const r = 12 + 22 * send;
          ctx.fillStyle = `rgba(255,236,170,${0.85 * send * (1 - 0.4 * send)})`;
          sparkle(ctx, n3x + Math.cos(a) * r, n3y + Math.sin(a) * r, 2 + 2.4 * send);
          ctx.fill();
        }
      }
      veil(c, 0.58, 0.5);
    },
  };

  const SCENES = { supernova, spacetime, network, matrix, synapses, zoom, flipbook, cosmos, clockwork, collider, rhea, praxis };

  // ======================================================================================================
  // Motor
  // ======================================================================================================
  const items = [];
  let frame = 0;
  let last = 0;
  const isEditorial = () => root.dataset.seriousMode === 'true';
  const isDocumentary = () => root.dataset.documentationMode === 'true';
  const modeOn = (item) => !isEditorial() && (!isDocumentary() || (item.projectScene && !contrast.matches));
  const isPlaying = (item) => item.visible && !item.frozen && modeOn(item);

  const viewH = () => window.innerHeight || 800;
  // window.scrollY pode forçar layout quando o DOM está sujo (gaveta animando); o scroll é guardado
  // num listener passivo e o resto do motor lê só esta variável.
  let scrollNow = window.scrollY;
  window.addEventListener('scroll', () => { scrollNow = window.scrollY; }, { passive: true });
  // Posição do hospedeiro sem tocar no layout: mede-se de vez em quando (resize, entrada na tela,
  // a cada 1,5 s) e o resto é aritmética com o scroll.
  const measure = (c) => {
    const r = c.host.getBoundingClientRect();
    scrollNow = window.scrollY;
    c.pageTop = r.top + scrollNow;
    c.measuredAt = performance.now();
  };
  const place = (c) => {
    const scrollY = scrollNow;
    c.top = c.pageTop - scrollY;
    if (!c.win) return;
    const off = clamp(Math.round(scrollY - c.pageTop - (c.win - viewH()) / 2), 0, c.h - c.win);
    if (off !== c.off) {
      c.off = off;
      c.canvas.style.transform = `translate3d(0,${off}px,0)`;
    }
  };

  const resize = (c) => {
    const r = c.host.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width));
    const h = Math.max(1, Math.round(r.height));
    if (w === c.w && h === c.h && !c.stale) return;
    c.stale = false;
    c.w = w; c.h = h;
    scrollNow = window.scrollY;
    c.pageTop = r.top + scrollNow;
    c.measuredAt = performance.now();
    // Hospedeiro bem mais alto que a tela: o canvas cobre só uma janela de ~1,5 viewport.
    const tall = !c.scene.persistent && h > viewH() * 1.7;
    c.win = tall ? Math.min(h, Math.ceil(viewH() * 1.5)) : 0;
    c.off = 0;
    c.vh = viewH();
    c.dpr = Math.min(window.devicePixelRatio || 1, tall ? 1 : (w * h > 700000 ? 1.25 : 1.5), c.lowQuality ? 1 : 9);
    c.canvas.width = Math.round(w * c.dpr);
    c.canvas.height = Math.round((c.win || h) * c.dpr);
    c.canvas.style.height = c.win ? `${c.win}px` : '';
    c.canvas.style.bottom = c.win ? 'auto' : '';
    c.canvas.style.willChange = c.win ? 'transform' : '';
    c.canvas.style.transform = '';
    c.st = {};
    c.scene.init(c);
    place(c);
    c.dirty = true;
  };

  const paint = (c, t, dt) => {
    const { ctx } = c;
    ctx.setTransform(c.dpr, 0, 0, c.dpr, 0, -c.off * c.dpr);
    if (!c.scene.persistent) ctx.clearRect(0, c.off, c.w, c.win || c.h);
    ctx.save();
    c.scene.draw(c, t, dt);
    ctx.restore();
  };

  // Regulador de taxa: o intervalo entre quadros do navegador (média móvel) diz se o aparelho aguenta.
  let rafGap = 1 / 60;
  let lastRaf = 0;
  let halfRate = false;
  let skip = false;
  const navOpen = () => root.dataset.navOpen === 'true';
  const govern = (now) => {
    if (lastRaf) rafGap += (Math.min(0.2, (now - lastRaf) / 1000) - rafGap) * 0.06;
    lastRaf = now;
    halfRate = navOpen() || (halfRate ? rafGap > 0.0215 : rafGap > 0.029);
  };

  const tick = (now) => {
    frame = 0;
    if (reduce || document.hidden) {
      last = 0;
      lastRaf = 0;
      return;
    }
    govern(now);
    // Em meia taxa, desenha um quadro sim, outro não; o relógio das cenas segue o tempo real.
    skip = halfRate && !skip;
    if (!skip) {
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0.016;
      last = now;
      for (const c of items) {
        if (!isPlaying(c)) continue;
        c.t += dt;
        if (now - c.measuredAt > 1500) measure(c);
        place(c);
        paint(c, c.t, dt);
      }
    }
    if (items.some(isPlaying) && !document.hidden) frame = requestAnimationFrame(tick);
    else {
      last = 0;
      lastRaf = 0;
    }
  };
  const wake = () => {
    if (frame || document.hidden || reduce || !items.some(isPlaying)) return;
    last = 0;
    lastRaf = 0;
    frame = requestAnimationFrame(tick);
  };
  const refresh = () => {
    if (reduce) {
      for (const c of items) if (modeOn(c) && !c.frozen) { place(c); paint(c, c.scene.still || 0, 0.016); }
    } else {
      wake();
    }
  };

  const mount = (host) => {
    const scene = SCENES[host.dataset.scene];
    const projectScene = host.hasAttribute('data-project-scene');
    if (!scene || host._scene || (!projectScene && (isDocumentary() || isEditorial()))) return;
    const canvas = document.createElement('canvas');
    canvas.className = 'scene-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    host.insertBefore(canvas, host.firstChild);
    const c = {
      host, canvas, ctx: canvas.getContext('2d'), scene, projectScene, w: 0, h: 0, dpr: 1, st: {}, t: scene.still ? Math.random() * 3 : 0, visible: false,
      reduced: reduce, pointer: { on: false, x: 0, y: 0 },
    };
    if (!c.ctx) return;
    host._scene = c;
    items.push(c);
    resize(c);
    host.addEventListener('pointermove', (e) => { const r = host.getBoundingClientRect(); c.pointer.on = true; c.pointer.x = e.clientX - r.left; c.pointer.y = e.clientY - r.top; }, { passive: true });
    host.addEventListener('pointerleave', () => { c.pointer.on = false; }, { passive: true });
    if (reduce && modeOn(c)) paint(c, scene.still || 0, 0.016);
  };

  const init = () => {
    document.querySelectorAll('[data-scene]').forEach(mount);
    if ('ResizeObserver' in window) {
      const ro = new ResizeObserver((entries) => {
        for (const e of entries) {
          const c = e.target._scene;
          if (!c) continue;
          resize(c);
          if (reduce && modeOn(c)) paint(c, c.scene.still || 0, 0.016);
        }
      });
      items.forEach((c) => ro.observe(c.host));
    }
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        for (const e of entries) { const c = e.target._scene; if (c) c.visible = e.isIntersecting; }
        wake();
      }, { rootMargin: '80px 0px' });
      items.forEach((c) => io.observe(c.host));
    } else {
      items.forEach((c) => { c.visible = true; });
      wake();
    }
    let resizeTimer = 0;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        for (const c of items) if (c.win || Math.abs(viewH() - c.vh) > 120) { c.stale = true; resize(c); }
        refresh();
      }, 150);
    }, { passive: true });
    let scrollFrame = 0;
    window.addEventListener('scroll', () => {
      if (!reduce || scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        scrollFrame = 0;
        for (const c of items) if (c.win && modeOn(c) && !c.frozen) { place(c); paint(c, c.scene.still || 0, 0.016); }
      });
    }, { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        last = 0;
      } else {
        wake();
      }
    });
    new MutationObserver(refresh).observe(root, { attributes: true, attributeFilter: ['data-serious-mode', 'data-documentation-mode', 'data-nav-open'] });
    motion.addEventListener('change', () => {
      reduce = motion.matches;
      for (const c of items) c.reduced = reduce;
      refresh();
    });
    contrast.addEventListener('change', refresh);
    window.addEventListener('portfolio:language', refresh);
    window.PortfolioScenes = {
      renderAt(host, t) { const c = host._scene; if (!c) return false; c.frozen = true; resize(c); place(c); if (c.scene.persistent) { c.st = {}; c.scene.init(c); } c.reduced = true; paint(c, t, 0.016); c.reduced = reduce; return true; },
    };
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
