// Filme controlado pela rolagem: 150 quadros desenhados em um canvas.
{
  const N = 150, root = document.documentElement;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches || navigator.connection?.saveData;
  const canvas = document.getElementById('tela'), ctx = canvas.getContext('2d', { alpha: false });
  // Sem movimento ou economia de dados: ficam as cinco cenas empilhadas, sem baixar o filme.
  if (!calm && ctx) start();

  function start() {
    root.classList.add('on');
    const film = document.getElementById('filme'), bar = document.getElementById('barra'), hint = document.getElementById('dica');
    const scenes = [...document.querySelectorAll('.scene')].map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out }));
    const tall = matchMedia('(max-aspect-ratio: 1/1)');
    let set = {}, frames, pos = 0, goal = 0, drawn = '', raf = 0;

    const path = i => `film/${tall.matches ? 'm' : 'd'}/${String(i).padStart(3, '0')}.webp?v=2`;

    // Primeiro o quadro atual, depois de 8 em 8, 4 em 4... o filme já responde antes de baixar tudo.
    function load() {
      const key = tall.matches ? 'm' : 'd';
      if (set[key]) { frames = set[key]; return; }
      const own = frames = set[key] = Array(N).fill(null), order = [], seen = new Set();
      const add = i => { if (i >= 0 && i < N && !seen.has(i)) { seen.add(i); order.push(i); } };
      add(Math.round(goal)); add(0); add(N - 1);
      for (const step of [8, 4, 2, 1]) for (let i = 0; i < N; i += step) add(i);
      const urls = order.map(path); let k = 0;
      const next = () => {
        if (k >= order.length) return;
        const i = order[k], img = new Image(); img.decoding = 'async'; img.src = urls[k++];
        img.onload = () => { own[i] = img; if (own === frames) ask(); next(); };
        img.onerror = next;
      };
      if (canvas.dataset.pack) { packs(key, own); return; }
      next(); setTimeout(() => { for (let j = 0; j < 5; j++) next(); }, 60);
    }

    // Prévia: os mesmos quadros vêm agrupados em poucos arquivos, também do geral para o detalhe.
    async function packs(key, own) {
      for (let n = 0; n < +canvas.dataset.pack; n++) {
        try {
          const data = await (await fetch(`film/${key}-${n}.json`)).json();
          for (const [i, b64] of data) {
            const img = new Image();
            img.onload = () => { own[i] = img; if (own === frames) ask(); };
            img.src = URL.createObjectURL(new Blob([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], { type: 'image/webp' }));
          }
        } catch { /* segue com os quadros que já chegaram */ }
      }
    }

    function near(i) {
      for (let d = 0; d < N; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
      return -1;
    }

    function size() {
      const r = Math.min(devicePixelRatio || 1, 2), w = canvas.clientWidth, h = canvas.clientHeight;
      const s = Math.min(r, 1920 / w);
      canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); drawn = '';
    }

    function paint() {
      const i = near(Math.round(pos)); if (i < 0) return;
      const img = frames[i], id = img.src; if (id === drawn) return; drawn = id;
      const W = canvas.width, H = canvas.height, s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
      const w = img.naturalWidth * s, h = img.naturalHeight * s;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, (W - w) / 2, (H - h) * .6, w, h);
      for (let k = 1; k < 4; k++) frames[i + k]?.decode?.().catch(() => {});
    }

    function read() {
      const r = film.getBoundingClientRect(), run = r.height - innerHeight;
      goal = Math.min(1, Math.max(0, -r.top / run)) * (N - 1);
    }

    function text() {
      for (const { el, a, b } of scenes) {
        const o = Math.max(0, Math.min(1, (pos - a) / 5, (b - pos) / 5));
        el.style.opacity = o; el.style.visibility = o > .02 ? 'visible' : 'hidden';
        el.style.transform = `translateY(${pos < a + 5 ? (1 - o) * 26 : (o - 1) * 26}px)`;
      }
      bar.style.transform = `scaleX(${pos / (N - 1)})`;
      hint.style.opacity = pos > 3 ? 0 : 1;
    }

    function tick() {
      raf = 0; read();
      const d = goal - pos; pos = Math.abs(d) < .04 ? goal : pos + d * .16;
      paint(); text();
      if (pos !== goal) ask();
    }
    function ask() { if (!raf) raf = requestAnimationFrame(tick); }

    read(); pos = goal; size(); load(); ask();
    addEventListener('scroll', ask, { passive: true });
    let lastW = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== lastW || !tall.matches) { lastW = innerWidth; size(); } ask(); });
    tall.addEventListener('change', () => { size(); load(); ask(); });
  }
}
