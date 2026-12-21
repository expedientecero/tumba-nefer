/* La tumba de Nefer · progreso, comprobador, marcador y expediente.
   Todo se guarda solo en el navegador del lector (localStorage). */
(() => {
  const K = 'nefer:v1';
  const MAX = 78;                       // 26 enigmas × 3 escarabajos
  const ESC = '𓆣';
  let st;
  try { st = JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { st = {}; }
  st.e = st.e || {};
  const save = () => { try { localStorage.setItem(K, JSON.stringify(st)); } catch (e) {} };
  const rec = n => st.e[n] || (st.e[n] = {});
  const resuelto = r => !!(r && (r.ok || r.sol));
  const pts = r => (r && r.ok && !r.ayuda) ? Math.max(1, 3 - (r.p1 ? 1 : 0) - (r.p2 ? 1 : 0)) : 0;
  const total = () => { let t = 0; for (let i = 1; i <= 26; i++) t += pts(st.e[i]); return t; };
  const hechos = () => { let t = 0; for (let i = 1; i <= 26; i++) if (resuelto(st.e[i])) t++; return t; };
  const rango = t => t >= 70 ? ['Detective del mamur', 'Ni la Policía de Luxor lo habría hecho mejor.']
    : t >= 50 ? ['Ayudante de registro', 'Lo has anotado todo, como pedía la doctora.']
    : t >= 25 ? ['Aprendiz de escriba', 'Has aprendido a leer lo que otros no ven.']
    : ['Turista del Nilo', 'El caso está resuelto. La próxima vez, menos pistas.'];
  window.Nefer = { st, save, rec, resuelto, pts, total, hechos, rango, MAX, ESC };

  const $ = s => document.querySelector(s);
  const norm = v => (v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const digitos = v => (v || '').replace(/[^0-9]/g, '');
  async function sha(t) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  }
  const escarabajos = (n, de = 3) => `<span class="esc on">${ESC.repeat(n)}</span><span class="esc off">${ESC.repeat(de - n)}</span>`;

  /* ---------- página de enigma o metaenigma ---------- */
  const n = document.body.dataset.n;
  if (n) {
    const r = rec(n);
    document.querySelectorAll('details[data-k]').forEach(d => {
      d.addEventListener('toggle', () => {
        if (!d.open) return;
        const k = d.dataset.k;
        if (!r.ok && !r[k]) {
          r[k] = true;
          if (k === 'sol') r.ayuda = true;
          save(); pinta(); avisa();
        }
      });
    });
    const f = $('#comprobar');
    if (f) f.addEventListener('submit', async ev => {
      ev.preventDefault();
      const out = $('#veredicto');
      if (!window.crypto || !crypto.subtle) { out.textContent = 'Tu navegador no permite comprobar respuestas en esta página.'; out.className = 'veredicto mal'; return; }
      const sal = 'nefer1923|' + n + '|';
      const okP = (await sha(sal + norm($('#palabra').value))) === f.dataset.hp;
      const tieneC = !!f.dataset.hc;
      const okC = !tieneC || (await sha(sal + digitos($('#cifra').value))) === f.dataset.hc;
      let msg, cls = 'mal';
      if (okP && okC) {
        const nuevo = !r.ok; r.ok = true; save();
        msg = n === 'meta' ? 'Correcto. El mamur rompe el sello del informe.'
          : (r.ayuda ? 'Correcto. La prueba pasa a tu expediente (resuelta con ayuda).' : 'Correcto. La prueba pasa a tu expediente.');
        cls = 'bien';
        if (nuevo) avisa();
      } else if (okP && tieneC) msg = 'La palabra-llave es correcta, pero la cifra no. Revisa tus cálculos.';
      else if (okC && tieneC) msg = 'La cifra es correcta, pero la palabra-llave no.';
      else msg = 'Todavía no. Si te atascas, abre la Pista 1.';
      out.textContent = msg; out.className = 'veredicto ' + cls;
      pinta();
    });
    function avisa() { document.dispatchEvent(new CustomEvent('nefer:cambio')); }
    function pinta() {
      const m = $('#marcador');
      if (m && n !== 'meta') {
        const potencial = r.ayuda ? 0 : Math.max(1, 3 - (r.p1 ? 1 : 0) - (r.p2 ? 1 : 0));
        const linea = r.ok ? (r.ayuda ? 'Resuelto con ayuda · 0 escarabajos' : `Resuelto · ${pts(r)} de 3 escarabajos`)
          : r.sol ? 'Has abierto la solución · resuelto con ayuda'
          : `Si lo resuelves ahora: ${potencial} de 3 escarabajos`;
        m.innerHTML = `<div>${escarabajos(r.ok ? pts(r) : (r.sol ? 0 : potencial))}</div><p>${linea}</p><p class="tot">Total: ${total()} de ${MAX} · ${hechos()} de 26 enigmas · <a href="../../expediente/">Ver expediente</a></p>`;
      }
      document.querySelectorAll('[data-si-resuelto]').forEach(el => { el.hidden = !resuelto(r); });
    }
    pinta();
  }

  /* ---------- índice ---------- */
  document.querySelectorAll('.lista a[data-n]').forEach(a => {
    const r = st.e[a.dataset.n];
    if (resuelto(r)) {
      a.classList.add('hecho');
      const s = document.createElement('span'); s.className = 'mini';
      s.innerHTML = a.dataset.n === 'meta' ? '✓' : (r.ok && !r.ayuda ? ESC.repeat(pts(r)) : 'con ayuda');
      a.appendChild(s);
    }
  });
  const tot = $('#total');
  if (tot) {
    const t = total(); const h = hechos();
    tot.innerHTML = h ? `<b>${t}</b> de ${MAX} escarabajos · ${h} de 26 enigmas resueltos · ${rango(t)[0]}` : 'Todavía no has resuelto ningún enigma.';
  }
})();
