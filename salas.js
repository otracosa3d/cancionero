"use strict";
/* ================= salas en vivo =================
   Quien canta abre una sala y los demás entran con el link. Por Supabase Realtime solo pasan
   mensajes entre los celulares conectados: ni las canciones ni las salas se guardan ahí. */
const RT = { url: "https://pnaxqzxktdxethpsufhp.supabase.co", key: "sb_publishable_fERZFXdOJWcuD7gfkOKWSA_JchrROq3" }; // clave pública, hecha para ir en la página
const LIB_RT = ["https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js", "sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p"];
const LIB_QR = ["https://cdn.jsdelivr.net/npm/qrcode-generator@2.0.4/dist/qrcode.js", "sha384-e9EFD6BGC90bkW9aDV5xbbBfzwN7G8YImHao2lfLVKV/hPB0E0go+H3I64h7oHtA"];
const script = ([src, integrity]) => new Promise((ok, no) => { const s = Object.assign(document.createElement("script"), { src, integrity, crossOrigin: "anonymous", onload: ok, onerror: () => { s.remove(); no(new Error("no cargó " + src)); } }); document.head.append(s); });

/* sala = { id, host }. El resto es el estado de la conexión y de lo que se está viendo. */
let sala = null, cli = null, canal = null, lista = false, gente = 0, hayHost = false, reint = 0, desde = "lib";
const linkSala = () => location.href.split("#")[0] + "#sala=" + sala.id;
const idNuevo = () => [...crypto.getRandomValues(new Uint8Array(12))].map(n => "abcdefghijkmnpqrstuvwxyz23456789"[n % 32]).join("");
const YO = idNuevo();

async function conecta(){
  const mia = sala; if (!mia) return; clearTimeout(reint); lista = false; estadoSala();
  const otra = () => { clearTimeout(reint); reint = setTimeout(conecta, 3000); };
  try { if (!window.supabase?.createClient) await script(LIB_RT); } catch { if (sala === mia) otra(); return; }
  if (sala !== mia) return;
  cli ??= supabase.createClient(RT.url, RT.key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const viejo = canal; canal = null; if (viejo) try { await cli.removeChannel(viejo); } catch {}
  if (sala !== mia || canal) return;
  const c = canal = cli.channel("sala-" + mia.id, { config: { broadcast: { self: false }, presence: { key: YO } } });
  if (mia.host) c.on("broadcast", { event: "hola" }, () => { pideCancion = true; });
  else c.on("broadcast", { event: "va" }, m => { if (canal === c) recibe(m.payload); }).on("broadcast", { event: "fin" }, () => { if (canal === c) terminada(); });
  c.on("presence", { event: "sync" }, () => { if (canal !== c) return; const p = Object.values(c.presenceState()).map(x => x[0]); gente = p.filter(x => !x?.host).length; hayHost = p.some(x => x?.host); estadoSala(); });
  c.subscribe(st => { if (canal !== c) return;
    lista = st === "SUBSCRIBED"; estadoSala();
    if (lista) { c.track({ host: mia.host }); if (mia.host) pideCancion = true; else di("hola", {}); } else otra(); });
}
function di(event, payload){ if (canal && lista) canal.send({ type: "broadcast", event, payload }).catch(() => {}); }
function desconecta(){ clearTimeout(reint); const c = canal; canal = null; lista = false; gente = 0; hayHost = false; sala = null; if (c) cli.removeChannel(c).catch(() => {}); }

/* ---------- quien canta ---------- */
let pideCancion = false, enviado = "", ultimo = 0, verC = "", verN = 0, enSala = null;
function emite(){ // mira en qué va la canción y avisa solo si algo cambió
  if (!sala?.host || !lista) return;
  if (view === "song") enSala = S; else if (view === "lib" || view === "imp") enSala = null;
  const s = enSala, c = s ? { t: s.t, a: s.a, x: s.x, tr: s.tr, capo: s.capo } : null, txt = JSON.stringify(c);
  const nueva = txt !== verC; if (nueva) { verC = txt; verN++; }
  const p = view === "song" && play, porVoz = p && cfg.voz, n = performance.now();
  const w = porVoz ? pos - all.findIndex(x => x.l === cur) : null, run = !!$("#body.run");
  const huella = [verN, cur, p, run, w, p && !porVoz ? Math.round(t0) : 0, s ? dur(cur) : 0].join();
  if (huella === enviado && !pideCancion && n - ultimo < 4000) return;
  enviado = huella; ultimo = n;
  di("va", { v: YO + verN, l: cur, p, run, w, e: p ? Math.round(n - t0) : 0, ms: s ? dur(cur) : 0, ...(nueva || pideCancion ? { c } : {}) });
  pideCancion = false;
}
setInterval(emite, 100);
const guardaSala = () => save("sala", sala?.host ? { id: sala.id, at: Date.now() } : null);
const chapa = () => sala?.host ? b("sala", `<span class="vivo"></span><span class="nviv">${textoSala()}</span>`, "lnk") : b("sala", "Cantar con otros", "lnk");
const textoSala = () => !lista ? "Conectando…" : gente === 0 ? "Sala abierta" : gente === 1 ? "1 persona viendo" : gente + " personas viendo";
function estadoSala(){
  document.querySelectorAll(".nviv").forEach(e => e.textContent = textoSala());
  if (view === "oir") { const e = $("#oir-est"); if (e) e.textContent = estadoOir(); }
}
function salaVista(){ // pantalla para invitar
  const u = linkSala();
  app.innerHTML = `<div class="st"><h2>Tu sala está abierta</h2>
    <p>Quien entre con este link ve la letra y los acordes de lo que vas cantando, al mismo tiempo que tú.</p>
    <p class="dim"><span class="vivo"></span> <span class="nviv" role="status">${textoSala()}</span></p>
    <label>Link de la sala<input id="lnk" value="${esc(u)}" readonly></label>
    <div class="row">${b("compartir", "Compartir link", "pri")}${b("copiar", "Copiar link")}</div>
    <div id="qr" hidden></div>
    <div class="row">${b("volver", desde === "song" ? "Volver a la canción" : "Elegir canción")}${b("finSala", "Cerrar la sala", "lnk del")}</div>
    <p class="dim sm">Mantén esta página abierta mientras cantas: si cambias de aplicación, la letra se pausa. Las canciones no se guardan en internet.</p></div>`;
  (async () => { try { if (!window.qrcode) await script(LIB_QR); const q = qrcode(0, "M"); q.addData(u); q.make(); const e = $("#qr"); if (e && sala) { e.innerHTML = q.createSvgTag({ cellSize: 5, margin: 0, scalable: true, alt: "Código QR para entrar a la sala" }) + `<p>Escanéalo para entrar</p>`; e.hidden = false; } } catch {} })();
}

/* ---------- quien mira ---------- */
let va = null, verG = "", pidio = 0, visto = 0;
const estadoOir = () => !lista ? "Conectando…" : !hayHost ? "Esperando a quien canta. Entrarás solo cuando se conecte." : !S ? "Está eligiendo la canción…" : va?.p ? "En vivo" : "En pausa";
function oir(){
  dock.hidden = false; document.documentElement.classList.toggle("sc", !cfg.acg);
  if (!S) app.innerHTML = `<div class="st" style="padding-top:22vh"><h1>Cancionero</h1><p id="oir-est" role="status">${estadoOir()}</p><p class="dim">La letra aparecerá aquí y avanzará sola.</p></div>`;
  else { P = parse(S.x); N = P.filter(l => l.k === "ln").length; cur = Math.min(cur, Math.max(0, N - 1));
    app.innerHTML = `<div id="song"><p class="dim"><span class="vivo"></span> <span id="oir-est" role="status">${estadoOir()}</span></p><h2 style="margin-top:8px">${esc(S.t)}</h2><p class="dim">${esc(S.a)}${S.capo ? ` · Capo en traste ${S.capo}` : ""}</p><div id="body" style="margin-top:18px">${songHTML(P, S.tr)}</div></div>`; mapa(); setRun(!!va?.run); }
  dockOir(); if (S) mark(!!va?.run);
}
function dockOir(){
  dock.innerHTML = `<div>${optsOpen ? `<div id="opts" class="st">${step("Tamaño de letra", "fs", cfg.fs)}
      <div class="row sp"><span>Ver acordes</span>${b("acg", cfg.acg ? "Sí" : "No", "", "", `aria-pressed="${cfg.acg}"`)}</div>
      ${cfg.acg ? `<div class="row sp"><span>Nombres de acordes</span>${b("not", cfg.not === "la" ? "Do Re Mi" : "C D E")}</div>` : ""}
      <div class="row sp"><span>Colores</span>${b("tema", cfg.tema === "claro" ? "Modo oscuro" : "Modo claro")}</div></div>` : ""}
    ${S && cfg.acg ? `<div id="dia"></div>` : ""}<div class="ctl sp">${b("salir", "Salir de la sala", "lnk")}${b("opts", "Ajustes", "", "", `aria-expanded="${optsOpen}"`)}</div></div>`;
  if (S) chordsNow();
}
function recibe(m){
  if (!m || typeof m !== "object" || view !== "oir") return;
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || 0)), v = String(m.v);
  visto = performance.now(); hayHost = true;
  if (v !== verG && m.c === undefined) { if (visto - pidio > 700) { pidio = visto; di("hola", {}); } return; } // llegó tarde: pide la canción completa
  const antes = va, otraL = cur, d = { l: num(m.l, 0, 1e5), p: !!m.p, run: !!m.run, w: m.w === null ? null : num(m.w, -1, 1e4) }; va = d;
  const nueva = v !== verG;
  if (nueva) { verG = v; const c = m.c;
    const s = c && typeof c.x === "string" && c.x.length < 1e5 ? { t: String(c.t).slice(0, 200), a: String(c.a ?? "").slice(0, 200), x: c.x, tr: num(c.tr, -11, 11), capo: num(c.capo, 0, 12), d: null, sec: 5 } : null;
    const misma = S && s && S.t === s.t, y = scrollY; S = s; cur = d.l; if (s) s.sec = num(m.ms, 300, 6e5) / 1000; oir(); if (misma) { if (!d.run) scrollTo(0, y); } else if (!d.run) scrollTo(0, 0); }
  if (!S) return estadoSala();
  S.sec = num(m.ms, 300, 6e5) / 1000; cur = Math.min(d.l, Math.max(0, N - 1)); t0 = performance.now() - num(m.e, 0, 6e5);
  setRun(d.run);
  if (!nueva && (cur !== otraL || (d.p && !antes?.p))) mark(d.run);
  if (d.w !== null && d.p) { pos = all.findIndex(x => x.l === cur) + d.w; pinta(); }
  estadoSala();
}
setInterval(() => { if (view === "oir" && S && va?.p && va.w === null && performance.now() - visto < 12000) sing(); }, 60);
function terminada(){ desconecta(); S = null; va = null; verG = ""; awake(false); dock.hidden = true; history.replaceState(null, "", location.href.split("#")[0]);
  app.innerHTML = `<div class="st" style="padding-top:22vh"><h2>La sala terminó</h2><p class="dim">Gracias por cantar. También puedes armar tu propio cancionero aquí.</p><div class="row">${b("salir", "Ir a mi cancionero", "pri")}</div></div>`; }

/* ---------- acciones y arranque ---------- */
const actSala = {
  sala(){ if (view !== "sala") desde = view === "song" ? "song" : "lib"; if (!sala) { sala = { id: idNuevo(), host: true }; guardaSala(); enviado = verC = ""; enSala = desde === "song" ? S : null; conecta(); } view = "sala"; render(); },
  volver(){ view = desde; render(); },
  async compartir(){ const url = linkSala(); if (!navigator.share) return actSala.copiar(); try { await navigator.share({ title: "Canta conmigo", text: "Entra para ver la letra mientras canto:", url }); } catch (e) { if (e.name !== "AbortError") actSala.copiar(); } },
  async copiar(){ try { await navigator.clipboard.writeText(linkSala()); toast("Link copiado. Pégalo donde quieras."); } catch { $("#lnk")?.select(); toast("Mantén presionado el link para copiarlo."); } },
  finSala(){ if (!confirm("¿Cerrar la sala? Los demás dejarán de ver la letra.")) return; di("fin", {}); const v = desde; setTimeout(() => { desconecta(); guardaSala(); view = v; render(); toast("Sala cerrada."); }, 250); },
  salir(){ location.href.includes("#") && history.replaceState(null, "", location.href.split("#")[0]); desconecta(); awake(false); document.documentElement.classList.remove("sc"); S = null; va = null; verG = ""; cur = 0; optsOpen = false; view = "lib"; render(); },
  acg(){ setCfg("acg", !cfg.acg); oir(); }
};
function entra(){ // ¿se abrió con el link de una sala?
  const id = /^#sala=([a-z0-9]{12})$/.exec(location.hash)?.[1], mia = load("sala", null), vale = mia && Date.now() - mia.at < 12 * 36e5; // una sala olvidada no sigue abierta al otro día
  if (mia && !vale) save("sala", null);
  if (id && !(vale && mia.id === id)) { if (sala) desconecta(); stop(); sala = { id, host: false }; S = null; va = null; verG = ""; cur = 0; optsOpen = false; view = "oir"; awake(true); conecta(); }
  else if (vale && !sala) { sala = { id: mia.id, host: true }; conecta(); }
}
addEventListener("hashchange", () => { if (/^#sala=/.test(location.hash) && location.hash !== "#sala=" + sala?.id) { entra(); render(); } });
document.addEventListener("visibilitychange", () => { if (!sala) return; if (document.hidden) return emite();
  if (sala.host) pideCancion = true; else awake(true); if (!lista || !cli?.realtime.isConnected()) conecta(); else if (!sala.host) di("hola", {}); });
addEventListener("online", () => { if (sala) conecta(); });
