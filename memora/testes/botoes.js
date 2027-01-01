// Aperta todos os botões, links, seletores e linhas tocáveis de cada tela e janela, partindo sempre dos mesmos dados.
// Acusa: erro no console, botão que não faz nada, botão coberto por outra coisa e tela que estoura a largura.
const H = require("./harness"); const { Cloud, openDevice, ev, cloudReady, sleep, ok, section } = H;
const { planoExemplo } = require("./plano");

function install() {
  window.CRAWL = (() => {
    const errs = []; window.addEventListener("error", e => errs.push(e.message)); window.addEventListener("unhandledrejection", e => errs.push("promessa: " + (e.reason?.message || e.reason)));
    window.open = () => { errs.touch = 1; return null; };
    let snap; const wait = ms => new Promise(r => setTimeout(r, ms)), clone = v => JSON.parse(JSON.stringify(v));
    const save = () => { snap = { S: clone(S), C: clone(CARDS), M: clone(SIMS) }; };
    const reset = async () => {
      document.querySelectorAll(".ov,.toast,.mv-ghost").forEach(x => x.remove()); if (focusOn) { document.querySelector("#focus")?.remove(); focusOn = false; document.querySelector(".app").inert = false; }
      GENRUN?.ctl?.abort(); simBusy = null; for (const k in S) delete S[k]; Object.assign(S, clone(snap.S)); CARDS = clone(snap.C); SIMS = clone(snap.M);
      studyState = orgState = fcDeck = fcSel = simFolder = simOpen = simTake = missOpen = null; takeRunning = null; simGen = null; fcSearch = fcState = taskSubj = ""; simFilter = "todas"; statTab = "estudo"; iaTab = "gerar"; iaTabNext = null; triSkip.clear();
      errView = { status: "pendente", subject: "", reason: "", q: "" }; Object.assign(evo, { gran: "dia", subj: "", month: "", day: "", year: 0, heat: "estudo" }); Object.assign(dash, { gran: "d7", subj: "" }); IMP.done = null; Object.assign(planV, { sem: "", books: false }); Object.assign(ag, { off: 0, day: -1, mode: "" }); schedOpen = false; blkSig = "";
      document.documentElement.classList.toggle("light", !!S.settings.light); document.activeElement?.blur?.();
    };
    const SEL = 'button,a[href],[role="button"],[role="checkbox"],select,input[type="checkbox"],input[type="radio"],[data-go],[data-blk],[data-hday],.c[title],.tc[title],summary,.item.click,.folder';
    const vis = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest("[inert]") && (e.tagName === "SUMMARY" || !e.closest("details:not([open])")); };
    const root = () => { const o = [...document.querySelectorAll(".ov")].pop(); return o || document.querySelector("#focus") || document.querySelector("#view"); };
    const list = () => [...root().querySelectorAll(SEL)].filter(vis);
    const sig = () => JSON.stringify([S, Object.values(CARDS).map(c => [c.id, c.updatedAt, c.deleted, c.deck]), SIMS, route, scrollY | 0]).length + "|" + document.body.innerHTML.replace(/style="[^"]*"/g, "").replace(/\d\d:\d\d(:\d\d)?/g, "") + JSON.stringify([...document.querySelectorAll("input,select,textarea,details")].map(x => [x.value, x.checked, x.open])) + JSON.stringify(S.settings) + JSON.stringify(S.timer);
    const name = e => (e.id ? "#" + e.id + " " : "") + [...e.attributes].filter(a => /^data-/.test(a.name)).map(a => `[${a.name}]`).join("") + " " + (e.getAttribute("aria-label") || e.textContent || e.title || "").trim().replace(/\s+/g, " ").slice(0, 45);
    const kind = e => e.tagName + "." + e.className.toString().split(" ").filter(c => !/^(on|sel|open|l\d|now|fut|top|today)$/.test(c)).join(".") + "#" + (e.id || "") + [...e.attributes].filter(a => /^data-/.test(a.name)).map(a => a.name).join() + (e.closest("[data-task],[data-ses],[data-card],[data-err],[data-tr],[data-subj],[data-deck],[data-exam]") ? "*" : e.textContent.trim().slice(0, 14));
    async function press(e) {
      if (e.tagName === "SELECT") { if (e.options.length < 2) return; e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); } else e.click();
    }
    /* open: função que leva até a tela; path: cliques já feitos dentro dela */
    async function screen(label, open, path = [], depth = 0, seenOv = new Set()) {
      const out = { n: 0, bad: [], ov: 0 };
      const arrive = async () => { await reset(); open(); await wait(12); for (const i of path) { const e = list()[i]; if (!e) return false; await press(e); await wait(40); } return true; };
      if (!await arrive()) return out;
      if (document.documentElement.scrollWidth > innerWidth) out.bad.push(`${label}: estoura a largura`);
      const seen = new Set(), todo = []; list().forEach((e, i) => { if (e.disabled) return; const k = kind(e); if (seen.has(k)) return; seen.add(k); todo.push(i); });
      for (const i of todo) {
        if (!await arrive()) break; let e = list()[i]; if (!e || e.disabled) continue; const nm = name(e), at = root();
        e.scrollIntoView({ block: "center", inline: "center" }); await wait(5);
        if (!e.isConnected) { await wait(200); e = list()[i]; if (!e) continue; }   // a tela se redesenhou sozinha enquanto rolava
        let hit, free = false; for (let t = 0; t < 14 && !free; t++) { if (t) { await wait(50); if (t === 7) e.scrollIntoView({ block: "center", inline: "center" }); } const r = e.getClientRects()[0] || e.getBoundingClientRect(); hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); free = !!hit && (e.contains(hit) || !!hit.closest("label")?.contains(e)); }
        if (!free) out.bad.push(`${label}: "${nm}" coberto por ${hit ? (hit.id || hit.className || hit.tagName) : "nada"}`);
        const isOn = /\b(on|cur|now)\b/.test(e.className) || e.getAttribute("aria-current") || e.id === "syncNow" || e.dataset.gsize === "full", sel1 = e.tagName === "SELECT" && e.options.length < 2, n0 = errs.length, before = sig(); errs.touch = 0; out.n++;
        const ext = e.tagName === "A" && /^https?:/.test(e.getAttribute("href")); if (ext) continue;
        const file = e.matches("label,button") && /foto|arquivo|anex|import/i.test(nm);
        let picked = 0; const ck = HTMLInputElement.prototype.click; HTMLInputElement.prototype.click = function () { if (this.type === "file") { picked = 1; return; } return ck.call(this); };
        try { await press(e); await wait(45); } catch (x) { errs.push(x.message); }
        let same = sig() === before; if (same) { await wait(500); same = sig() === before; } HTMLInputElement.prototype.click = ck;
        if (errs.length > n0) out.bad.push(`${label}: "${nm}" deu erro: ${errs.slice(n0).join(" / ")}`);
        else if (same && !isOn && !sel1 && !picked && !errs.touch) out.bad.push(`${label}: "${nm}" não fez nada`);
        const top = root(); if (top !== at && depth < 2 && (top.classList.contains("ov") || top.id === "focus")) {
          const key = (top.querySelector("h2,h1")?.textContent || top.id).replace(/["“].*["”]/, "").slice(0, 40); if (!seenOv.has(key)) { seenOv.add(key); const s = await screen(`${label} › ${key}`, open, [...path, i], depth + 1, seenOv); out.n += s.n; out.ov += s.ov + 1; out.bad.push(...s.bad); }
        }
      }
      return out;
    }
    return { save, screen, wait };
  })();
}
const dados = () => {
  const now = Date.now(), k = n => dkey(new Date(now + n * 864e5)); Cloud.off = true;
  S.settings.subjects = [["Biologia", "#4cc38a"], ["Física", "#6aa7ff"], ["Fisica", "#6aa7ff"], ["Química", "#b49cff"]].map(x => ({ name: x[0], color: x[1] }));
  S.tasks = ["todo", "doing", "done"].map((st, i) => ({ id: "t" + i, text: "Tarefa " + i, note: "nota", subject: "Física", prio: "alta", due: k(i - 1), status: st, done: st === "done", doneAt: st === "done" ? now : 0, work: 500, runStart: st === "doing" ? now : 0, createdAt: now }));
  S.sessions = [0, 1, 2, 9].map(i => ({ id: "tm-" + i, subject: i % 2 ? "Biologia" : "Fisica", date: k(-i), start: now - i * 864e5 - 36e5, dur: 3000 })); S.revlog = { [k(-1)]: { n: 9, ok: 7 } };
  S.exams = [{ id: "x1", name: "FAMERP", date: k(20), tasks: [{ id: "xt", text: "Rever ondas", done: false }] }]; S.agenda = [0, 1, 2, 3, 4, 5, 6].map(d => ({ id: "b" + d, day: d, start: "14:00", end: "15:00", subject: "Biologia", title: "Genética" }));
  S.decks = [{ id: "d1", name: "Bio", subject: "Biologia", createdAt: 1 }, { id: "d2", name: "Citologia", subject: "Biologia", parent: "d1", createdAt: 2 }]; CARDS = {};
  [0, 1, 2, 3].forEach(i => { CARDS["c" + i] = Object.assign(newCard(i < 3 ? "d1" : "d2", "Frente " + i, "Verso " + i), { id: "c" + i }, i ? { reps: 3, ok: 2, bad: i, lapses: 1, ivl: i === 2 ? 30 : 2, due: now - 1000 } : {}); });
  S.errors = [0, 1, 2].map(i => ({ id: "e" + i, source: i === 2 ? "sim" : "manual", sim: "s1", simName: "Simulado A", q: 1, subject: "Biologia", topic: "Genética " + i, note: "obs", kind: "erro", reason: i === 1 ? "atencao" : "", createdAt: now + i }));
  S.simfolders = [{ id: "f1", name: "FAMERP", qn: 8, dur: 60, subjects: ["Biologia", "Física"], ranges: "", essay: true, createdAt: 1 }];
  const q = i => ({ s: i % 2 ? "Biologia" : "Física", r: ["c", "e", "b", "c"][i % 4], g: i === 3, c: "Conteúdo " + i, n: "" }), qt = i => ({ d: "Biologia", c: "Genética", t: "Texto", e: "Enunciado " + i, a: ["um", "dois", "três", "quatro", "cinco"], k: "A", r: "Porque sim." });
  const mk = (id, name, x) => Object.assign({ id, folder: "f1", name, date: k(-3), qn: 8, dur: 60, q: Array.from({ length: 8 }, (_, i) => q(i)), createdAt: now, updatedAt: now, files: [], notes: "" }, x);
  const gen = { name: "ENEM", model: "enem", level: "real", alts: 5, tier: "default", dur: 60, focus: "", desc: "", status: "pronto" };
  SIMS = { s1: mk("s1", "Simulado A", {}), g1: mk("g1", "Inédito", { gen, q: Array.from({ length: 4 }, (_, i) => ({ s: "Biologia", r: "", c: "Genética", n: "", qt: qt(i) })), qn: 4 }), g2: mk("g2", "Inédito feito", { gen, take: { done: true, spent: 900, finishedAt: now }, q: Array.from({ length: 4 }, (_, i) => ({ s: "Biologia", r: i ? "e" : "c", m: i ? "B" : "A", k: "A", c: "Genética", n: "", qt: qt(i) })), qn: 4 }) };
  S.memory = [{ id: "m1", k: "objetivo", t: "Quero Medicina na Famerp", by: "eu", at: now }, { id: "m2", k: "preferencia", t: "Prefere cartões curtos", by: "ia", at: now }];
  const act = [{ k: "task", text: "20 questões de cinemática", subject: "Física", due: "", prio: "alta" }, { k: "block", day: 2, start: "16:00", end: "17:00", subject: "Física", title: "Física: ondas" }, { k: "cards", subject: "Física", topic: "Ondas" }, { k: "sim" }];
  S.mentor = [{ id: "q1", by: "eu", t: "O que eu estudo agora?", at: now - 9 }, { id: "r1", by: "ia", t: "Comece por Física.", at: now - 8, acts: act }, { id: "r2", by: "ia", t: "Depois, revise.", at: now - 7, acts: [{ k: "focus", subject: "Física", min: 50 }, { k: "review" }] }];
  S.trash = []; trashAdd("card", "Cartão velho", { id: "zz" }); S.timer = Object.assign(S.timer, { running: false, acc: 0 }); CRAWL.save();
};
const TELAS = {
  "Hoje": () => go("painel"), "Missão": () => { missOpen = "cards"; go("missao"); }, "Mentor": () => go("mentor"), "Mentor, começo": () => { S.mentor = []; go("mentor"); }, "Mentor sem resposta": () => { S.mentor = S.mentor.slice(0, 1); go("mentor"); }, "Pendências": () => go("pendencias"), "Horários": () => go("horarios"),
  "Plano vazio": () => go("plano"), "Plano": () => { CRAWL.plano(); go("plano"); }, "Plano, outra semana": () => { CRAWL.plano(); Object.assign(planV, { sem: "s2", books: true }); go("plano"); }, "Hoje com plano": () => { CRAWL.plano(); go("painel"); },
  "Missão do plano": () => { CRAWL.plano(); missOpen = buildMission().find(m => m.type === "block" && !m.done)?.id; go("missao"); }, "Horários do plano, semana": () => { CRAWL.plano(); ag.mode = "semana"; go("horarios"); }, "Horários do plano, dia": () => { CRAWL.plano(); ag.mode = "dia"; go("horarios"); },
  "Provas do plano": () => { CRAWL.plano(); go("provas"); }, "Pendências agendadas": () => { S.tasks[0].start = dayAdd(dkey(), 3); schedOpen = true; go("pendencias"); }, "Mentor com plano": () => { CRAWL.plano(); S.mentor = [{ id: "q1", by: "eu", t: "Foco?", at: 1 }, { id: "r1", by: "ia", t: "Assim.", at: 2, acts: [{ k: "week", sem: "s1", foco: { 0: { s: "Física", t: "Ondas" } } }] }]; go("mentor"); },
  "Flashcards": () => go("flashcards"), "Pasta": () => { fcDeck = "d1"; go("flashcards"); }, "Subpasta": () => { fcDeck = "d2"; go("flashcards"); }, "Selecionar cartões": () => { fcDeck = "d1"; fcSel = new Set(["c1"]); go("flashcards"); },
  "Estudar": () => { go("flashcards"); startStudy(null); }, "Estudar, verso": () => { go("flashcards"); startStudy(null); studyState.shown = true; render(); }, "Organizar": () => { go("flashcards"); openOrganizer("d1"); },
  "Tempo": () => go("tempo"), "Tempo contando": () => { go("tempo"); startTimer("Física"); render(); }, "Foco": () => { go("painel"); openFocus(); }, "Foco contando": () => { go("painel"); openFocus({ subject: "Física", min: 25, start: true }); },
  "IA": () => go("ia"), "IA importar": () => openImport("d1"), "IA memória": () => { go("ia"); iaTab = "memoria"; render(); document.querySelectorAll("details").forEach(d => d.open = true); }, "Erros": () => go("erros"),
  "Simulados": () => go("simulados"), "Pasta de simulados": () => { simFolder = "f1"; go("simulados"); }, "Simulado": () => { simFolder = "f1"; simOpen = "s1"; go("simulados"); }, "Inédito": () => { simFolder = "f1"; simOpen = "g1"; go("simulados"); }, "Inédito feito": () => { simFolder = "f1"; simOpen = "g2"; go("simulados"); },
  "Prova": () => { simFolder = "f1"; simOpen = simTake = "g1"; takeMode = "q"; takeIdx = 1; go("simulados"); }, "Folha": () => { simFolder = "f1"; simOpen = simTake = "g1"; takeMode = "sheet"; go("simulados"); }, "Criar simulado": () => { go("simulados"); document.querySelector("#genNew").click(); },
  "Mapa": () => go("mapa"), "Provas": () => go("provas"), "Evolução": () => go("estatisticas"), "Evolução, simulados": () => { statTab = "simulados"; go("estatisticas"); }, "Dados": () => { go("dados"); document.querySelectorAll("details").forEach(d => d.open = true); }
};
async function scenarioBotoes(browser, only) {
  const todas = Object.keys(TELAS); let total = 0, janelas = 0;
  const devs = ["ipad", "phone"];
  for (const device of devs) {
    section(`[${device}] todos os botões de ${todas.length} telas`);
    const filas = [0, 1, 2].map(i => todas.filter((_, j) => j % 3 === i));
    await Promise.all(filas.map(async (fila, w) => {
      const A = await openDevice(browser, new Cloud(), { device, name: device + w }); await cloudReady(A); await ev(A, install); await A.frame.evaluate(`CRAWL.plano = ${planoExemplo}`); await ev(A, dados);
      for (const t of fila) { if (only && !only.includes(t)) continue;
        const r = await A.frame.evaluate(`CRAWL.screen(${JSON.stringify(t)}, ${TELAS[t]})`); total += r.n; janelas += r.ov;
        ok(!r.bad.length, `${t}: ${r.n} botões, ${r.ov} janelas` + r.bad.map(b => "\n      - " + b).join(""));
      }
      await A.context.close();
    }));
  }
  console.log(`    ${total} toques, ${janelas} janelas abertas`);
}
module.exports = { scenarioBotoes };
