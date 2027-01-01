// Redesenho: missão, foco em tela cheia, motivo em um toque, mapa da prova, matérias repetidas, FSRS e a Evolução.
const H = require("./harness"); const { Cloud, openDevice, reload, ev, cloudReady, settle, sleep, ok, section, step } = H; const { U } = require("./walkthrough");
async function scenarioNovo(browser) {
  const cloud = new Cloud();
  section("[ipad] missão, foco, motivos, mapa e matérias");
  const A = await openDevice(browser, cloud, { device: "ipad", name: "ipad" }); A.touch = true; const a = U(A); H.R.dev = A; await cloudReady(A);
  await ev(A, () => {
    S.settings.subjects = ["Fisica", "Física", "Biologia"].map((name, i) => ({ name, color: ["#ef6b6b", "#6aa7ff", "#4cc38a"][i] })); S.settings.goalMin = 120;
    const at = (n, h) => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, h).getTime(); }, day = n => dkey(new Date(at(n, 12)));
    S.sessions = [["tm-1", "Biologia", 1, 8, 7200], ["tm-2", "Física", 1, 14, 3600], ["m-3", "Biologia", 2, 12, 1800], ["tm-4", "Fisica", 3, 9, 3600], ["tm-5", "Biologia", 40, 9, 5400]].map(x => ({ id: x[0], subject: x[1], date: day(x[2]), start: at(x[2], x[3]), dur: x[4] }));
    S.revlog = {}; S.tasks = [{ id: "t1", text: "Lista de cinemática", note: "", subject: "Fisica", prio: "alta", due: day(1), status: "todo", done: false, work: 0, runStart: 0, createdAt: Date.now() }];
    S.errors = [1, 2].map(i => ({ id: "e" + i, source: "manual", subject: "Biologia", topic: "Genética " + i, note: "", kind: "erro", createdAt: i }));
    commit("settings", "sessions", "tasks", "errors"); go("missao");
  }); await sleep(500);
  await step("juntar matérias repetidas e desfazer", async () => {
    await a.tap("#dupGo"); ok(await a.st(() => !S.tasks.some(t => t.subject === "Fisica") && !S.sessions.some(t => t.subject === "Fisica") && !subjects().some(s => s.name === "Fisica")), "tudo passa para Física");
    ok(await a.st(() => S.sessions.length === 5 && S.sessions.reduce((x, s) => x + s.dur, 0) === 21600), "nenhuma sessão some");
    await a.undo(); ok(await a.st(() => S.tasks[0].subject === "Fisica" && S.sessions.filter(s => s.subject === "Fisica").length === 1 && subjects().map(s => s.name).join() === "Fisica,Física,Biologia"), "desfazer volta ao que era");
    await a.tap("#dupGo");
  });
  await step("missão começa pelo atrasado e abre o foco", async () => {
    await a.tap('[data-m="t-t1"] [data-mopen]'); await sleep(400); await a.tap('[data-m="t-t1"] [data-mgo]'); await sleep(700);
    ok(await a.st(() => focusOn && S.timer.running && S.timer.subject === "Física" && S.tasks[0].status === "doing"), "conta o tempo na matéria e marca em andamento");
    await a.tap('#focus [data-f="pause"]'); ok(await a.st(() => !S.timer.running && S.timer.acc > 0), "pausar");
    await a.tap('#focus [data-f="close"]'); await sleep(350); ok(await a.st(() => !focusOn && !document.querySelector("#focus") && !document.querySelector(".app").inert), "sair devolve o app");
    await ev(A, () => { S.timer.acc = 0; commit("timer"); render(); });
    await a.tap('[data-m="t-t1"] [data-mdone]'); ok(await a.st(() => S.tasks[0].status === "done"), "concluir na missão");
  });
  await step("tela inicial com os conteúdos de sempre", async () => {
    await a.go("painel"); await sleep(900); const txt = await a.loc("#view").textContent();
    const falta = ["Estudo hoje", "Pendências", "Cartões para hoje", "Próxima prova", "Tempo de estudo", "Por matéria", "Prioridades", "Hoje na agenda", "Pontos fracos", "Tempo nas tarefas", "Caderno de erros", "Último simulado"].filter(x => !txt.includes(x)); ok(!falta.length, "tudo na mesma tela" + (falta.length ? ": falta " + falta : ""));
    ok(await a.st(() => document.querySelector("#evoTrend .sub").textContent.startsWith(fmtHM(16200))), "gráfico de 7 dias soma 4h30");
    await a.tap('[data-g2="mes"]'); ok(await a.st(() => document.querySelector("#evoTrend .sub").textContent.startsWith(fmtHM(21600)) && evo.gran === "dia"), "12 meses, sem mexer na Evolução"); await a.tap('[data-g2="d7"]');
    ok(await a.st(() => { const o = document.querySelector("#subnav .on").getBoundingClientRect(); return o.left >= 0 && o.right <= innerWidth; }), "a aba atual fica visível");
    await a.go("painel"); await a.tap('[data-go="pendencias"]'); ok(await a.st(() => route === "pendencias"), "tocar num indicador abre a tela dele"); await a.go("painel");
    await a.tap("#goFocus"); await sleep(600); ok(await a.st(() => focusOn), "Iniciar estudo abre o foco"); await a.tap('#focus [data-f="close"]'); await sleep(350);
  });
  await step("traçado do dia: estudado e planejado na hora certa", async () => {
    await ev(A, () => { const d = new Date(), at = h => new Date(d.getFullYear(), d.getMonth(), d.getDate(), h).getTime(), k = dkey(), t = { ses: S.sessions, ag: S.agenda }; window.__volta = t;
      S.sessions = [...t.ses, { id: "tm-tr", subject: "Biologia", date: k, start: at(9), dur: 3600 }, { id: "m-tr", subject: "Física", date: k, start: at(12), dur: 1800 }]; S.agenda = [{ id: "btr", day: todayWd(), start: "14:00", end: "16:00", subject: "Física", title: "Ondas" }]; go("painel"); render(); });
    ok(await a.st(() => { const px = s => { const e = document.querySelectorAll(s); return e.length === 1 ? [parseFloat(e[0].style.left), parseFloat(e[0].style.width)] : []; }, perto = (x, y) => Math.abs(x - y) < .1, [l, w] = px(".trd"), [pl, pw] = px(".trp"); return perto(l, tracePos(540)) && perto(l + w, tracePos(600)) && perto(pl, tracePos(840)) && perto(pl + pw, tracePos(960)) && perto(parseFloat(document.querySelector("#trNow").style.left), tracePos(nowMin())); }), "só o estudo com hora real entra, das 9h às 10h, e o bloco das 14h às 16h fica em contorno");
    await ev(A, () => { startTimer("Biologia"); S.timer.startedAt -= 12e5; render(); }); ok(await a.st(() => !!document.querySelector("#trNow.live") && (new Date().getHours() < 1 || !!document.querySelector("#trRun"))), "com o cronômetro ligado, o trecho de agora aparece");
    await ev(A, () => { S.timer.running = false; S.timer.acc = 0; S.sessions = __volta.ses; S.agenda = __volta.ag; render(); });
  });
  await step("motivo do erro em um toque", async () => {
    await a.go("erros"); await a.tap('[data-tri="conteudo"]').catch(async () => a.tap("[data-tri]")); await sleep(500);
    ok(await a.st(() => S.errors.filter(e => e.reason && e.reasonAt).length === 1 && missingReason().length === 1), "guarda o motivo e passa ao próximo");
    await a.undo(); ok(await a.st(() => missingReason().length === 2), "desfazer tira o motivo");
  });
  await step("mapa da prova", async () => {
    await a.go("mapa"); await a.tap('[data-bub="quimica"]'); ok(/Química/.test(await a.loc("#mapInfo").textContent()), "tocar numa matéria mostra os detalhes");
    ok(await a.st(() => { const w = k => document.querySelector(`[data-bub="${k}"]`).getBoundingClientRect().width; S.settings.plAim = "famerp"; render(); const r = w("biologia") > w("geografia"); delete S.settings.plAim; render(); return r; }), "matéria que vale mais aparece maior");
  });
  section("[ipad] evolução");
  await step("números batem com as sessões", async () => {
    await a.go("estatisticas"); await sleep(600);
    ok(await a.st(() => { const n = document.querySelector("#evoTrend .sub").textContent; return n.startsWith(fmtHM(16200)); }), "14 dias somam 4h30, sem a sessão antiga");
    await a.tap('[data-g2="mes"]'); ok(await a.st(() => document.querySelector("#evoTrend .sub").textContent.startsWith(fmtHM(21600))), "12 meses somam as 6 h");
    await a.tap('[data-esub="Biologia"]'); ok(await a.st(() => document.querySelector("#evoTrend .sub").textContent.startsWith(fmtHM(14400))), "filtrar por matéria"); await a.tap('[data-esub="Biologia"]');
  });
  await step("calendário e linha do tempo do dia", async () => {
    await ev(A, () => { evo.day = S.sessions[0].date; evo.month = evo.day.slice(0, 7); render(); });
    ok(await a.st(() => { const k = S.sessions[0].date, c = document.querySelector(`[data-cday="${k}"]`); return c.classList.contains("l4") && c.textContent.includes(fmtHM(10800)); }), "dia com a meta batida fica cheio");
    ok(await a.st(() => { const b = [...document.querySelectorAll("#evoDay .dayline i")].map(i => parseFloat(i.style.left)); return b.length === 2 && Math.abs(b[0] - 100 / 3) < .1 && Math.abs(b[1] - 1400 / 24) < .1; }), "sessões às 8h e às 14h no lugar certo");
    await ev(A, () => { evo.day = S.sessions[2].date; render(); }); ok(await a.st(() => !document.querySelector("#evoDay .dayline i") && /sem horário/.test(document.querySelector("#evoDay").textContent)), "sessão à mão não inventa horário");
    const m = await a.st(() => evo.month); await a.tap("#calPrev"); ok(await a.st(m => evo.month < m && !document.querySelector("#calNext").disabled, m), "mês anterior");
  });
  await step("ano e virada da meia-noite", async () => {
    ok(await a.st(() => studyRuns(dayTotals()).best) === 3, "maior sequência: 3 dias");
    ok(await a.st(() => document.querySelectorAll("[data-hday]").length === (new Date(evo.year, 1, 29).getMonth() === 1 ? 366 : 365)), "um quadrado por dia do ano");
    ok(await a.st(() => { const d = new Date(2026, 5, 11, 1).getTime(); S.sessions.push({ id: "tm-x", subject: "Biologia", date: "2026-06-11", start: d - 7200000, dur: 7200 }); const r = [daySpans("2026-06-10"), daySpans("2026-06-11")]; S.sessions.pop(); return r.every(x => x.length === 1 && Math.abs(x[0].b - x[0].a - 1 / 24) < 1e-6); }), "sessão que passa da meia-noite aparece nos dois dias");
  });
  await step("nada estoura a largura", async () => { for (const r of ["painel", "missao", "erros", "mapa", "estatisticas"]) { await a.go(r); ok(await a.st(() => document.documentElement.scrollWidth <= innerWidth), r); } });
  section("[ipad] cartões");
  await step("FSRS e filtros", async () => {
    ok(await a.st(() => { const c = g => { const x = { id: "x", front: "", back: "", reps: 0, lapses: 0, ivl: 0, ok: 0, bad: 0, due: 0 }; const n = schedule(x, g) || x; return Math.round(((n.due ?? x.due) - Date.now()) / 60000); }; const v = [0, 1, 2, 3].map(c); return v[0] < v[1] && v[1] < v[2] && v[2] < v[3]; }), "quanto melhor a lembrança, mais longe volta");
    await ev(A, () => { S.decks = [{ id: "d1", name: "Bio", subject: "Biologia", createdAt: 1 }]; commit("decks"); const mk = (id, o) => { CARDS[id] = Object.assign({ id, deck: "d1", front: id, back: "v", tags: [], reps: 0, lapses: 0, ivl: 0, ok: 0, bad: 0, due: Date.now(), createdAt: 1, updatedAt: 1 }, o); commitCard(CARDS[id]); }; mk("novo1", {}); mk("dificil1", { reps: 4, bad: 3, ivl: 1, due: Date.now() + 9e7 }); mk("dom1", { reps: 9, ok: 9, ivl: 40, due: Date.now() + 9e8 }); });
    await a.go("flashcards"); await a.tap('[data-deck="d1"] [data-act="open"]');
    for (const [f, id] of [["novo", "novo1"], ["erro", "dificil1"], ["dom", "dom1"]]) { await a.tap(`[data-fst="${f}"]`); ok(await a.st(id => [...document.querySelectorAll("[data-card]")].map(x => x.dataset.card).join() === id, id), "filtro " + f); }
  });
  await step("continua tudo lá depois de recarregar", async () => { await settle([A]); await reload(A); await cloudReady(A); ok(await a.st(() => S.sessions.length >= 5 && liveCards().length === 3 && subjects().length === 2), "sessões, cartões e matérias"); });
  await A.context.close();
}
module.exports = { scenarioNovo };
