"use strict";
/* Lee cancioneros en PDF en el propio navegador y los separa en canciones.
   Usa la posición de cada texto para saber qué acorde va sobre qué sílaba,
   estén los acordes arriba o abajo de la letra.
   Entrada: páginas = [{ items: [{ s, x, y, w, h, f }] }]   (y crece hacia arriba)
   esAcorde(texto) -> true si el texto es un acorde                                  */
function pdfACanciones(paginas, esAcorde){
  const NOTA = "(?:DO|RE|MI|FA|SOL|LA|SI|Do|Re|Mi|Fa|Sol|La|Si)";
  const limpiar = t => t.replace(/¡/g, "i").replace(/LÁ/g, "LA").replace(/\bMl(b)/g, "MI$1").replace(/\bSOl/g, "SOL").replace(/\bFam#/g, "Fa#m").replace(/([a-z0-9])\s+\/(?=[a-g]#?\b)/g, "$1/")
    .replace(new RegExp("\\s*-\\s*(?=" + NOTA + ")", "g"), " ").replace(new RegExp("([a-z0-9º°*])(?=(?:DO|RE|MI|FA|SOL|LA|SI)(?:[^A-Z]|$))", "g"), "$1 ").replace(/[,.()]/g, " ").replace(/-(?=\s|$)/g, " ");
  const ancho = c => /[iíljt.,'!¡|() ]/.test(c) ? .55 : /[mwMW]/.test(c) ? 1.5 : /[A-ZÑ]/.test(c) ? 1.25 : 1;
  const largo = t => { let n = 0; for (const c of t) n += ancho(c); return n || 1; };
  const indice = (t, frac) => { let q = frac * largo(t), i = 0; for (; i < t.length; i++) { q -= ancho(t[i]); if (q < -ancho(t[i]) / 2) break; } return i; };
  /* comienzos de sílaba del español, para no dejar el acorde a mitad de una */
  const silabas = t => { const V = "aeiouáéíóúüAEIOUÁÉÍÓÚÜ", v = c => c && V.includes(c), L = c => c && /[a-zñ]/i.test(c) && !v(c), r = []; const f = c => /[aeoáéóíú]/i.test(c);
    for (const m of t.matchAll(/[a-záéíóúüñ]+/gi)) { const w = m[0], b = m.index; r.push(b); let i = 0; while (i < w.length && !v(w[i])) i++;
      while (i < w.length) { let j = i + 1; while (j < w.length && v(w[j]) && !(f(w[j - 1]) && f(w[j]))) j++; // diptongos juntos
        if (j < w.length && v(w[j])) { r.push(b + j); i = j; continue; }
        let k = j; while (k < w.length && !v(w[k])) k++; if (k >= w.length) break;
        let c = k - 1; if (c > j && /^(ch|ll|rr|qu|[pbcgf][rl]|[dt]r)$/i.test(w.slice(c - 1, c + 1))) c--; if (c < j) c = j; r.push(b + c); i = k; } }
    return r; };
  const acordes = it => { // [{ t, x }] o null si el texto no son solo acordes
    const s = limpiar(it.s), out = []; const re = /\S+/g; let m; const L = largo(it.s);
    while ((m = re.exec(s))) { if (!esAcorde(m[0])) return null; out.push({ t: m[0], x: it.x + it.w * Math.min(1, (m.index ? largo(s.slice(0, m.index)) / L : 0)) }); }
    return out.length ? out : null;
  };
  /* tamaños y tipos de letra más usados en todo el documento */
  const cuenta = (o, k, n) => o[k] = (o[k] || 0) + n, mayor = o => Object.entries(o).sort((a, b) => b[1] - a[1])[0]?.[0];
  const cl = {}, ca = {};
  for (const p of paginas) for (const i of p.items) { const k = i.f + "|" + i.h.toFixed(0); if (acordes(i)) cuenta(ca, k, 1); else if (/[a-záéíóúñ]{2}/i.test(i.s)) cuenta(cl, k, i.s.length); }
  const kl = mayor(cl), ka = mayor(ca); if (!kl || !ka) return [];
  const hl = +kl.split("|")[1], ha = +ka.split("|")[1], fl = kl.split("|")[0], fa = ka.split("|")[0];
  const unir = its => { its = [...its].sort((a, b) => a.x - b.x); let t = "", fin = null; for (const i of its) { if (fin !== null && i.x - fin > i.h * .14 && !/\s$/.test(t) && !/^\s/.test(i.s)) t += " "; t += i.s; fin = i.x + i.w; } return t; };
  const filas = (its, tol) => { const r = []; for (const i of [...its].sort((a, b) => b.y - a.y)) { const f = r.find(f => Math.abs(f.y - i.y) <= tol); f ? f.its.push(i) : r.push({ y: i.y, its: [i] }); } return r; };

  /* títulos con sombra: el mismo texto dibujado varias veces y cortado en trozos distintos */
  const sinSombra = its => { const ok = [];
    for (const i of [...its].sort((a, b) => b.w - a.w)) {
      let a = i.x, b = i.x + i.w; for (const o of [...ok].sort((p, q) => p.x - q.x)) { const oa = o.x, ob = o.x + o.w; if (oa <= a + 3 && ob > a) a = Math.max(a, ob); else if (oa < b && ob >= b - 3) b = Math.min(b, oa); else if (oa > a && ob < b) b = oa; }
      if (b - a < i.h * .3) continue;
      const k = a === i.x ? 0 : Math.round((a - i.x) / i.w * i.s.length), j = b === i.x + i.w ? i.s.length : Math.round((b - i.x) / i.w * i.s.length);
      const t = i.s.slice(k, j); if (t.trim()) ok.push({ ...i, x: a, w: b - a, s: t }); }
    return ok; };
  const canciones = []; let actual = null, voto = 0;
  const armadas = [];
  for (const p of paginas) {
    p.items.forEach((i, n) => i.n = n); // orden en que el PDF dibuja cada texto
    const vis = []; // la misma palabra dibujada varias veces para hacer sombra
    for (const i of p.items) if (i.s.trim() && !vis.some(v => v.s === i.s && Math.abs(v.x - i.x) < 3 && Math.abs(v.y - i.y) < 3)) vis.push(i);
    const letra = [], ac = [], tit = [], sub = [];
    for (const i of vis) {
      if (i.h >= hl * 1.5 && /[A-Za-zÁÉÍÓÚÑ0-9]/.test(i.s) && !/www\.|\.com/.test(i.s) && i.f === fl) tit.push(i);
      else if (i.f === fa && Math.abs(i.h - ha) < .8 && acordes(i)) ac.push({ ...i, a: acordes(i) });
      else if (i.f === fa && Math.abs(i.h - ha) < .8 && /^\s*(intro|coda|inter)/i.test(i.s)) sub.push({ ...i, intro: 1 });
      else if ((i.f === fl && Math.abs(i.h - hl) < 1.6) || (i.f !== fa && Math.abs(i.h - hl) < .3 && /[a-záéíóúñ]{2,}\s+[a-záéíóúñ]{2}/.test(i.s))) letra.push(i);
      else if (i.f === fa || Math.abs(i.h - hl) < 4) sub.push(i);
    }
    if (!letra.length) continue;
    /* columnas: grupos de líneas que se traslapan en horizontal */
    const fl0 = []; // filas de letra: trozos seguidos
    for (const f of filas(letra, 2)) { const s = f.its.sort((a, b) => a.x - b.x); let g = [s[0]]; for (const i of s.slice(1)) { const u = g.at(-1); const sep = i.x - (u.x + u.w); if (sep > hl * 4 || (sep > hl * .5 && Math.abs(i.n - u.n) > 12)) { fl0.push({ y: f.y, its: g }); g = [i]; } else g.push(i); } fl0.push({ y: f.y, its: g }); }
    fl0.forEach(f => { f.x = f.its[0].x; f.x2 = f.its.at(-1).x + f.its.at(-1).w; });
    const izq = [...fl0].sort((a, b) => a.x - b.x), col = [];
    for (const f of izq) { const c = col.at(-1); if (c && f.x - c.x < hl * 7) c.f.push(f); else col.push({ x: f.x, f: [f] }); }
    /* trozos que caen dentro del ancho de otra columna son parte de ella, no una columna nueva */
    for (let i = 1; i < col.length; i++) { const c = col[i]; const d = col.slice(0, i).reverse().find(o => o.f.length > c.f.length && (() => { const v = o.f.map(f => f.x2).sort((a, b) => a - b); return v[Math.floor(v.length * .5)] > c.x || c.f.filter(f => o.f.some(g => Math.abs(g.y - f.y) < 2 && f.x - g.x2 < hl * 9)).length > c.f.length * .6 && o.f.filter(f => f.x2 > c.x + 20).length >= 3; })()); if (d) { d.f.push(...c.f); col.splice(i--, 1); } }
    /* una canción debajo de otra, con distinto margen, es la misma columna */
    for (let i = 1; i < col.length; i++) for (let j = 0; j < i; j++) { const R = o => ({ a: Math.min(...o.f.map(f => f.x)), b: o.f.map(f => f.x2).sort((a, b) => a - b)[Math.floor(o.f.length * .8)], t: Math.max(...o.f.map(f => f.y)), d: Math.min(...o.f.map(f => f.y)) }); const A = R(col[j]), B = R(col[i]);
      if ((A.d > B.t || B.d > A.t) && Math.min(A.b, B.b) - Math.max(A.a, B.a) > .3 * Math.min(A.b - A.a, B.b - B.a)) { col[j].f.push(...col[i].f); col[j].x = Math.min(col[j].x, col[i].x); col.splice(i, 1); i--; break; } }
    for (const c of col.filter(c => c.f.length < 3 && col.length > 1)) { const v = col.filter(o => o !== c && o.f.length >= 3).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0]; if (v) { v.f.push(...c.f); c.f = []; } }
    const cs = col.filter(c => c.f.length);
    for (const c of cs) { const g = []; for (const f of c.f) { const o = g.find(o => Math.abs(o.y - f.y) < 2); if (o) { o.its = [...o.its, ...f.its].sort((a, b) => a.x - b.x); o.x = o.its[0].x; o.x2 = Math.max(o.x2, f.x2); } else g.push(f); } c.f = g; } cs.forEach((c, i) => { const v = c.f.map(f => f.x2).sort((a, b) => a - b); c.x2 = Math.min(v[Math.floor(v.length * .95)] ?? v.at(-1), cs[i + 1] ? cs[i + 1].x : 1e9); c.x2 = v.at(-1) > c.x2 && !cs[i + 1] ? v.at(-1) : c.x2; });
    const enCol = (x, x2) => { const m = (x + x2) / 2; return cs.map(c => ({ c, d: m < c.x ? c.x - m : m > c.x2 ? m - c.x2 : 0, k: Math.abs(m - (c.x + c.x2) / 2) })).sort((a, b) => a.d - b.d || a.k - b.k)[0].c; };
    /* títulos: varias filas seguidas forman uno */
    const ft = []; for (const f of filas(tit, 4)) { const s = f.its.sort((a, b) => a.x - b.x); let g = [s[0]]; for (const i of s.slice(1)) { const u = Math.max(...g.map(o => o.x + o.w)); if (i.x - u > i.h * 2) { ft.push({ y: f.y, its: g }); g = [i]; } else g.push(i); } ft.push({ y: f.y, its: g }); }
    ft.forEach(f => { f.x = f.its[0].x; f.x2 = Math.max(...f.its.map(i => i.x + i.w)); f.h = f.its[0].h; });
    const ts = []; for (const f of ft) { const t = ts.find(t => t.b - f.y < f.h * 1.5 && t.b > f.y && Math.min(t.x2, f.x2) - Math.max(t.x, f.x) > 0); if (t) { if (t.b - f.y < 5) t.r.at(-1).its.push(...f.its); else t.r.push(f); t.b = f.y; t.x = Math.min(t.x, f.x); t.x2 = Math.max(t.x2, f.x2); } else ts.push({ r: [f], a: f.y, b: f.y, x: f.x, x2: f.x2 }); }
    ts.forEach(t => { t.c = enCol(t.x, t.x2); t.t = t.r.map(f => unir(sinSombra(f.its)).trim()).join(" ").replace(/\s+/g, " ");
      const deb = filas(sub.filter(i => i.y < t.b && i.y > t.b - 30 && i.x + i.w > t.x - 60 && i.x < t.x2 + 60), 3), tx = deb.map(f => unir(f.its)).join(" ");
      t.art = (/\(([^)]*)\)/.exec(tx)?.[1] || "").replace(/\s+/g, " ").trim(); const r = /(?:C(?:APO)?)\s*(IX|IV|V?I{1,3}|V)\b/.exec(tx.replace(/\([^)]*\)/, "")); t.capo = r ? { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9 }[r[1]] : 0; });
    /* dirección de los acordes: ¿arriba o abajo de la letra? */
    for (const a of ac) { let d = null; for (const f of fl0) if (a.x < f.x2 + 40 && a.x + a.w > f.x - 10) { const v = a.y - f.y; if (Math.abs(v) < hl * 1.6 && (d === null || Math.abs(v) < Math.abs(d))) d = v; } if (d !== null) voto += Math.sign(d); }
    cs.sort((a, b) => a.x - b.x);
    for (const c of cs) {
      const ev = c.f.map(f => ({ y: f.y, k: "l", f }));
      ts.filter(t => t.c === c).forEach(t => ev.push({ y: t.a, k: "t", t }));
      sub.filter(i => i.intro && enCol(i.x, i.x + i.w) === c).forEach(i => ev.push({ y: i.y, k: "i", t: limpiar(i.s) }));
      ev.sort((a, b) => b.y - a.y);
      for (const e of ev) {
        if (e.k === "t") canciones.push(actual = { t: e.t.t, a: e.t.art, capo: e.t.capo, l: [] });
        else if (actual) actual.l.push(e.k === "i" ? { y: e.y, intro: e.t, c } : { y: e.y, f: e.f, c, ac: [] });
      }
      c.ls = ev.filter(e => e.k === "l").map(e => e.f);
    }
    armadas.push({ ac, cs, fl0, enCol, canciones: canciones });
    for (const s of canciones) for (const l of s.l) if (l.p === undefined) l.p = armadas.length - 1;
  }
  /* un recuadro bajo otra canción puede ser la continuación de la de al lado: manda el orden del PDF */
  armadas.forEach((p, n) => {
    const nu = l => Math.min(...l.f.its.map(i => i.n)), tod = canciones.flatMap(s => s.l.filter(l => l.p === n && l.f).map(l => ({ s, l, n: nu(l) }))).sort((a, b) => a.n - b.n);
    for (let i = 1; i < tod.length; i++) { const a = tod[i - 1], b = tod[i]; if (a.s === b.s) continue;
      const de = b.s.l.indexOf(b.l), fin = a.s.l.at(-1) === a.l; if (!fin || !b.s.l.slice(0, de).some(l => l.f && l.p === n)) continue;
      const mov = b.s.l.slice(de).filter(l => l.f && nu(l) >= b.n); if (b.s.l.slice(0, de).some(l => l.f && nu(l) > b.n && nu(l) < Math.max(...mov.map(nu)))) continue;
      b.s.l = b.s.l.filter(l => !mov.includes(l)); a.s.l.push(...mov); tod.forEach(o => { if (mov.includes(o.l)) o.s = a.s; }); }
  });
  /* cada acorde a su línea */
  const abajo = voto < 0;
  armadas.forEach((p, n) => {
    const ls = canciones.flatMap(s => s.l.filter(l => l.p === n && l.f).map(l => ({ l, s })));
    for (const a of p.ac) for (const uno of a.a) {
      let mejor = null; for (const o of ls) { const v = abajo ? o.l.f.y - a.y : a.y - o.l.f.y; if (v < 1 || v > hl * 1.75) continue; const lim = p.cs[p.cs.indexOf(o.l.c) + 1]?.x ?? 1e9; if (uno.x < o.l.c.x - hl * 2 || uno.x >= lim - 6) continue; if (!mejor || v < mejor.v) mejor = { o, v }; }
      if (mejor) mejor.o.l.ac.push(uno); else (p.solos ??= []).push({ ...uno, y: a.y });
    }
  });
  /* acordes sin letra (intros, puentes): forman su propia línea */
  armadas.forEach((p, n) => { p.sueltos = 0;
    for (const f of filas(p.solos || [], 2)) for (const c of p.cs) { const lim = p.cs[p.cs.indexOf(c) + 1]?.x ?? c.x2 + 40, its = f.its.filter(a => a.x >= c.x - hl * 2 && a.x < lim - 6).sort((a, b) => a.x - b.x); if (!its.length) continue;
      let m = null; for (const s of canciones) s.l.forEach((l, i) => { if (l.p === n && l.c === c) { const v = f.y - l.y, d = v > 0 ? v : 1000 - v; if (!m || d < m.d) m = { s, i, v, d }; } });
      if (!m || Math.abs(m.v) > 120) { p.sueltos += its.length; continue; }
      m.s.l.splice(m.v > 0 ? m.i : m.i + 1, 0, { y: f.y, p: n, c, solo: its.map(a => a.t) }); } });
  /* texto final con el acorde entre corchetes */
  const salida = canciones.map(s => {
    const out = []; let ant = null;
    const paso = (() => { const d = []; s.l.forEach((l, i) => { const o = s.l[i - 1]; if (o && o.p === l.p && o.c === l.c) d.push(o.y - l.y); }); d.sort((a, b) => a - b); return d[Math.floor(d.length / 2)] || 20; })();
    s.l.forEach((l, i) => l.sig = s.l[i + 1]);
    for (const l of s.l) {
      if (ant && ant.p === l.p && ant.c === l.c && ant.y - l.y > paso * 1.35) out.push("");
      ant = l;
      if (l.intro) { const m = /^\s*(\w+)\s*:?\s*(.*)$/.exec(l.intro); out.push("[" + m[1] + "]"); if (m[2].trim() && m[2].trim().split(/\s+/).every(esAcorde)) out.push(m[2].trim().split(/\s+/).map(c => `[${c}]`).join(" ")); if (!(l.sig?.solo && Math.abs(l.sig.y - l.y) < 4)) out.push(""); continue; }
      if (l.solo) { const u = out.at(-1), mas = s.l.some(o => o.intro && Math.abs(o.y - l.y) < 4 && o.p === l.p && o.c === l.c) && /^\[.+\]$/.test(u || "") && esAcorde((/^\[([^\]]+)/.exec(u) || [])[1] || ""); if (mas) out.pop(); out.push((mas ? u + " " : "") + l.solo.map(c => `[${c}]`).join(" ")); continue; }
      let t = "", pos = []; const its = l.f.its; let fin = null;
      for (const i of its) { if (fin !== null && i.x - fin > i.h * .14 && !/\s$/.test(t)) t += " "; pos.push({ d: t.length, i }); t += i.s; fin = i.x + i.w; }
      const ins = l.ac.sort((a, b) => a.x - b.x).map(a => { const q = [...pos].reverse().find(q => q.i.x <= a.x + 1) || pos[0]; let k = q.d + (a.x <= q.i.x + 1 ? 0 : a.x >= q.i.x + q.i.w ? q.i.s.length : indice(q.i.s, (a.x - q.i.x) / q.i.w));
        if (k < t.length && /\S/.test(t.slice(k))) { const sl = silabas(t), z = sl.map(b => ({ b, d: Math.abs(b - k) })).sort((a, b) => a.d - b.d)[0]; if (z && z.d <= 4) k = z.b; }
        return { k: Math.min(k, t.length), t: a.t }; });
      let r = "", u = 0; for (const x of ins) { if (x.k > u) { r += t.slice(u, x.k); u = x.k; } r += (/\]$/.test(r) || (x.k >= t.length && !/\s$/.test(r)) ? " " : "") + `[${x.t}]`; } r += t.slice(u);
      out.push(r.replace(/(\s?\.){3,}/g, "…").replace(/^\s+|\s+$/g, "").replace(/ {2,}/g, " "));
    }
    const nom = s.t.toLowerCase().replace(/(^|[¿¡(])([a-zñáéíóú])/, (m, a, b) => a + b.toUpperCase());
    const art = s.a.toLowerCase().replace(/(^|[\s.\-])([a-zñáéíóú])/g, (m, a, b) => a + b.toUpperCase());
    return { t: nom, a: art, capo: s.capo, x: out.join("\n").replace(/\n{3,}/g, "\n\n").trim(), n: s.l.reduce((n, l) => n + (l.ac?.length || l.solo?.length || 0), 0), l: s.l.length };
  }).filter(s => s.l >= 4 && s.n >= 4);
  salida.sueltos = armadas.reduce((n, p) => n + (p.sueltos || 0), 0); salida.total = armadas.reduce((n, p) => n + p.ac.reduce((m, a) => m + a.a.length, 0), 0); salida.abajo = abajo;
  return salida;
}
/* Cancioneros escritos con letra de máquina (todas las letras del mismo ancho), en una o más columnas:
   títulos en negrita, artista en grande al empezar su sección y acordes sobre la letra.
   Devuelve null si el PDF no es de este tipo. Cada texto trae m = true si su letra es de ancho fijo. */
function pdfMaquina(paginas, esAcorde){
  const cuenta = (o, k, n) => o[k] = (o[k] || 0) + n, orden = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
  const fm = {}; let mono = 0, tot = 0;
  for (const p of paginas) for (const i of p.items) { tot += i.s.length; if (i.m) { mono += i.s.length; cuenta(fm, i.f + "|" + i.h.toFixed(0), i.s.length); } }
  if (!tot || mono / tot < .7) return null;
  const [fb, hb] = orden(fm)[0][0].split("|"), H = +hb, neg = orden(fm).map(([k]) => k.split("|")).find(([f, h]) => f !== fb && +h > H)?.[0]; if (!neg) return null;
  const cwB = (() => { const o = {}; for (const p of paginas) for (const i of p.items) if (i.f === fb && Math.abs(i.h - H) < .4 && i.s.length > 2) cuenta(o, (i.w / i.s.length).toFixed(1), 1); return +orden(o)[0][0]; })();
  /* columnas: los márgenes donde empiezan muchas más líneas que en el resto */
  const mx = {}; for (const p of paginas) for (const i of p.items) if (i.m) cuenta(mx, Math.round(i.x / 3), 1);
  const top = orden(mx), cols = []; for (const [k, n] of top) if (n > top[0][1] * .3 && !cols.some(c => Math.abs(c - k * 3) < H * 12)) cols.push(k * 3); cols.sort((a, b) => a - b);
  const linea = (its, x0, cw) => { let t = ""; for (const i of its) { let n = Math.max(0, Math.round((i.x - x0) / cw)); if (n < t.length) n = t.length && i.x - i.ant > cw * .4 ? t.length + 1 : t.length; t = t.padEnd(n) + i.s; } return t.replace(/\s+$/, ""); };
  /* si la línea tiene solo acordes la devuelve escrita como la entiende el cancionero, sin mover nada de lugar; si no, null */
  const ACO = "(?:[A-G]|DO|RE|MI|FA|SOL|LA|SI|Do|Re|Mi|Fa|Sol|La|Si)";
  const arregla = w => { let v = w.replace(/\*+$/, "").replace(/maj/i, "maj").replace(/sus/i, "sus").replace(/^(do|re|mi|fa|sol|la|si)(?=$|[#bm\d/])/i, m => m[0].toUpperCase() + m.slice(1).toLowerCase()).replace(/\\/g, "/").replace(/\/([#b]?\d+)[+*]?$/, "($1)"); return esAcorde(v) ? v : null; };
  const soloAc = t => {
    let l = t.replace(/[\[\](),|]/g, " ").replace(/\s[-–—]+(?=\s|$)/g, m => " ".repeat(m.length)).replace(new RegExp("(" + ACO + "[\\w#+°º]*)[-–—](?=" + ACO + ")", "g"), "$1 ").replace(/\S+(?:\/[^\s/]+){2,}/g, m => m.replace(/\//g, " "));
    let r = "", n = 0, claro = /\S\s{2,}\S/.test(l) || /^\s{2,}/.test(l);
    for (const m of l.matchAll(/\S+/g)) { const rep = /^x\d+$/i.test(m[0]), v = rep ? m[0] : arregla(m[0]); if (v === null) return null;
      if (!rep) { n++; if (esAcorde(m[0]) || /[#\d]|m$/.test(m[0])) claro = true; } r = r.length < m.index ? r.padEnd(m.index) + v : r + (r ? " " : "") + v; }
    return n && claro ? r : null; };
  const canc = []; let act = null, art = "";
  for (const p of paginas) {
    const grande = p.items.filter(i => !i.m && i.h > H * 2), its = p.items.filter(i => i.m || (i.h > H * .8 && i.h < H * 1.2 && !/^(índice|indice)$/i.test(i.s.trim())));
    if (its.length < 5) continue;
    if (grande.length) { // nombre del artista; suele venir dibujado dos veces para hacer sombra
      const v = []; for (const i of [...grande].sort((a, b) => a.x - b.x)) if (!v.some(o => o.s === i.s && Math.abs(o.x - i.x) < i.h * .08 && Math.abs(o.y - i.y) < i.h * .08)) v.push(i);
      const y = Math.max(...v.map(i => i.y)); let t = "", fin = null; for (const i of v.filter(i => y - i.y < i.h * .5)) { if (fin !== null && i.x - fin > i.h * .12) t += " "; t += i.s; fin = i.x + i.w; }
      if (/[a-z]{2}/i.test(t)) art = t.replace(/\s+/g, " ").trim(); }
    for (let c = 0; c < cols.length; c++) {
      const mias = its.filter(i => i.x >= cols[c] - H && i.x < (cols[c + 1] ?? 1e9) - H).sort((a, b) => b.y - a.y || a.x - b.x), fil = [];
      for (const i of mias) { const f = fil.at(-1); if (f && f.y - i.y < H * .45) f.its.push(i); else fil.push({ y: i.y, its: [i] }); }
      for (const f of fil) { f.its.sort((a, b) => a.x - b.x); f.its.forEach((i, n) => i.ant = n ? f.its[n - 1].x + f.its[n - 1].w : -1e9); f.cw = f.its[0].m ? f.its[0].w / f.its[0].s.length : cwB; f.t = linea(f.its, cols[c], f.cw); f.tit = f.its.every(i => i.f === neg) && /[\p{L}\d]/u.test(f.t); }
      let ant = null;
      fil.forEach((f, n) => {
        const sep = ant ? ant.y - f.y : 0;
        if (f.tit) { const t = f.t.replace(/\s+/g, " ").trim(); if (ant?.tit && sep < H * 2 && !act.l.length) act.t += " " + t; else canc.push(act = { t, a: art, l: [] }); ant = f; return; }
        if (!act) return; if (sep > H * 1.75 && act.l.length) act.l.push("");
        const ac = soloAc(f.t), sig = fil[n + 1];
        if (ac !== null && sig && !sig.tit && Math.abs(sig.cw - f.cw) > .1 && soloAc(sig.t) === null) act.l.push(soloAc(linea(f.its, cols[c], sig.cw)) ?? ac); // acordes y letra de distinto tamaño
        else { const m = /^(\s*(?:intro\w*|final|puente|coro|estribillo|solo|interludio|outro|verso|estrofa|riff|bajada|base)\s*\d?\s*:)(.+)$/i.exec(f.t), x = m && soloAc(m[2]); act.l.push(ac ?? (x ? m[1] + " " + x.trim() : f.t)); }
        ant = f; });
    }
  }
  const bonito = (t, todas) => t === t.toUpperCase() ? t.toLowerCase().replace(todas ? /(^|[\s.\-])(\p{L})/gu : /(^[¿¡("'\s]*|\(|\. )(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t;
  return canc.map(s => { const n = s.l.reduce((n, t) => n + (soloAc(t) ? t.trim().split(/\s+/).length : 0), 0);
    const it = /^(.{2,}?)\s*\(?intro\b.*$/i.exec(s.t); if (it) s.t = it[1]; return { t: bonito(s.t), a: s.a, capo: 0, x: s.l.join("\n").replace(/\n{3,}/g, "\n\n").replace(/^\n+|\s+$/g, ""), n, l: s.l.filter(Boolean).length }; }).filter(s => s.l >= 4);
}
if (typeof module !== "undefined") module.exports = Object.assign(pdfACanciones, { pdfMaquina });
