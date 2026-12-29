// "Montar rotina com IA" prioriza os erros dos simulados, do caderno e dos cartões, com o peso de cada prova.
const path = require("path");
const H = require("./harness"); const { Cloud, openDevice, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");

async function scenarioPrioridades(browser) {
  const cloud = new Cloud();
  const A = await openDevice(browser, cloud, { device: "desktop", name: "pc" }); const u = U(A); R.dev = A;
  await cloudReady(A);
  const planCall = () => cloud.aiCalls.filter(c => /planejador de estudos/.test(c.prompt)).pop();
  const ctxOf = c => JSON.parse(c.prompt.match(/^Contexto: (.*)$/m)[1]);
  const close = () => u.tap(".ov [data-x]");

  section("Rotina com IA a partir dos erros");
  await step("sem nenhum erro registrado", async () => {
    await u.go("horarios"); await u.tap("#aiPlan"); await u.waitFor(() => document.querySelector("#plPrio")?.textContent);
    ok(/Ainda não há erros registrados/.test(await u.st(() => document.querySelector("#plPrio").textContent)), "a janela explica que ainda não há erros");
    await u.ok(); await u.waitFor(() => /Adicionar 2 blocos/.test(document.querySelector(".ov [data-ok]")?.textContent || ""));
    ok(ctxOf(planCall()).prioridades.length === 0, "a rotina é gerada mesmo sem erros"); await close();
  });
  await step("um erro diferente em cada fonte", async () => {
    await u.st(() => {
      const q = (s, c, r, x) => ({ s, c, r, g: false, n: "", ...x });
      ["Fisica", "Biologia", "Química", "Inglês"].forEach(n => ensureSubject(n));
      const s = { id: "sim1", folder: "f1", name: "Simulado A", date: dkey(), qn: 7, dur: 60, manual: null, files: [], analysis: null, createdAt: Date.now(),
        q: [q("Física", "Lei de Snell", "e"), q("Física", "Colisões", "c"), q("Química", "Pilhas", "e", { an: true }), q("Inglês", "Interpretação de texto ", "e"), q("Inglês", "Interpretação de texto", "b"), q("Inglês", "Vocabulário", "c"), q("Matematica", "P.A.", "")] };
      S.simfolders.push({ id: "f1", name: "Famerp", qn: 7, dur: 60, subjects: [], ranges: "", createdAt: Date.now() }); commit("simfolders"); SIMS[s.id] = s; commitSim(s);
      S.errors.push({ id: "e1", source: "manual", kind: "erro", subject: "Química", topic: "Estequiometria", note: "", reason: "", reviewed: false, createdAt: Date.now() });
      S.errors.push({ id: "e2", source: "sim", sim: "sim1", simName: "Simulado A", q: 0, kind: "erro", subject: "Física", topic: "Lei de Snell", note: "", reason: "", reviewed: false, createdAt: Date.now() });
      commit("errors");
      S.decks.push({ id: "d1", name: "Biologia", subject: "Biologia", createdAt: Date.now() }); commit("decks");
      const c = { id: "c1", deck: "d1", front: "O que é meristema?", back: "Tecido", tags: ["meristemas"], ease: 2.3, ivl: 0, reps: 0, lapses: 1, ok: 0, bad: 1, due: Date.now(), hist: [], source: "ia", createdAt: Date.now() }; CARDS[c.id] = c; commitCard(c);
    });
    await settle([A]);
    const snap = () => u.st(() => JSON.stringify([S.errors, S.tasks, S.agenda, S.decks, S.exams, S.simfolders, SIMS, CARDS, S.settings.subjects]));
    const before = await snap(), w0 = cloud.writes;
    await u.go("horarios"); await u.tap("#aiPlan"); await u.pick("#plAim", "famerp");
    const txt = await u.st(() => document.querySelector("#plPrio").textContent);
    ok(/Óptica/.test(txt), "erro do simulado aparece na lista (Lei de Snell, em Óptica)");
    ok(/Estequiometria/.test(txt), "erro do caderno aparece na lista");
    ok(/Botânica/.test(txt), "cartão errado uma vez aparece na lista (meristemas, em Botânica)");
    ok(/Edital Famerp 2027/.test(txt) && /Aprova Total/.test(txt), "a fonte dos pesos aparece");
    ok(!/Pilha|Eletroqu/.test(txt), "questão anulada não conta");
    await A.page.screenshot({ path: path.join(SHOTS, "prioridades-pc.png") });
    await u.ok(); await u.waitFor(() => /Adicionar 2 blocos/.test(document.querySelector(".ov [data-ok]")?.textContent || ""));
    const ctx = ctxOf(planCall()); const all = JSON.stringify(ctx.prioridades);
    ok(/Óptica/.test(all) && /Estequiometria/.test(all) && /Botânica/.test(all), "os três erros chegam à IA");
    ok(ctx.provaAlvo === "Famerp" && ctx.prioridades.some(p => p.materia === "Fisica"), "vai a prova escolhida e o nome da matéria como o aluno cadastrou");
    await close(); await settle([A]);
    ok(await snap() === before, "simulados, caderno, cartões, agenda e matérias ficam iguais (gravações na nuvem: " + (cloud.writes - w0) + ")");
    ok(await u.st(() => S.settings.plAim) === "famerp", "a prova escolhida fica guardada");
  });
  await step("cálculo", async () => {
    const r = await u.st(() => {
      const get = (aim, k) => studyPriorities(aim).find(p => p.key === k); const order = aim => studyPriorities(aim).map(p => p.key);
      const o = {}; const f = get("famerp", "fisica"); o.dup = [f.errQ, f.nQ];
      o.fam = order("famerp"); o.enem = order("enem");
      const base = f.score; const e = S.errors.find(x => x.id === "e2"); e.reviewed = true; o.rev = get("famerp", "fisica").score < base; e.reviewed = false;
      o.neutral = studyPriorities("famerp").every(p => p.topics.every(t => t.f >= 1 && t.f <= 2));
      o.same = canonSubj("Matematica") === canonSubj("Matemática") && canonSubj("L. Portuguesa") === canonSubj("Língua Portuguesa") && canonSubj("Educação Física") === "";
      o.area = matchTopic("natureza", "Ecologia")[0]; o.ind = matchTopic("fisica", "Corrente elétrica induzida por campo magnético");
      const x = SIMS.sim1.q[1]; x.r = "e"; x.c = "Assunto raro"; o.rare = get("famerp", "fisica").topics.find(t => t.name === "Assunto raro")?.f; x.r = "c"; x.c = "Colisões";
      const d = n => dkey(new Date(Date.now() + n * DAY)); const ex = S.exams;
      S.exams = [{ id: "p", name: "Famerp", date: d(-3) }]; o.past = autoAim(); S.exams.push({ id: "q", name: "FUVEST 2028", date: d(20) }, { id: "r", name: "Enem", date: d(9) }); o.next = autoAim(); S.exams = ex;
      return o;
    });
    ok(r.dup[0] === 1 && r.dup[1] === 2, "a mesma questão no simulado e no caderno conta uma vez: " + r.dup);
    ok(r.fam.indexOf("fisica") < r.fam.indexOf("ingles"), "na Famerp, Física (1 erro) fica acima de Inglês (2 erros): " + r.fam);
    ok(r.fam.join() !== r.enem.join(), "trocar a prova muda a ordem: " + r.enem);
    ok(r.rev, "erro revisado pesa menos"); ok(r.rare === 1 && r.neutral, "assunto fora do levantamento fica com peso neutro");
    ok(await u.st(() => { const bk = S.settings.subjects; S.settings.subjects = [{ name: "Literatura" }, { name: "Portugues" }]; S.errors.push({ id: "tmp", source: "manual", kind: "erro", subject: "Literatura", topic: "Parnasianismo", reviewed: false }); const n = studyPriorities("famerp").find(p => p.key === "portugues").name; S.errors.pop(); S.settings.subjects = bk; return n; }) === "Portugues", "Literatura entra em Português, com o nome que o aluno cadastrou");
    ok(r.same, "nomes diferentes da mesma matéria são somados"); ok(r.area === "biologia", "assunto de Ciências da Natureza vai para a matéria certa"); ok(r.ind === null, "indução magnética não vira eletrodinâmica");
    ok(r.past === "media" && r.next === "enem", "automático usa a próxima prova cadastrada, e a média quando todas já passaram");
  });
  await step("celular", async () => {
    const C = await openDevice(browser, cloud, { device: "phone", name: "celular" }); C.touch = true; await cloudReady(C); const v = U(C);
    await v.go("horarios"); await v.tap("#aiPlan"); await v.waitFor(() => document.querySelector("#plPrio")?.textContent);
    ok(await v.st(() => document.querySelector("#plAim").value === "famerp"), "a prova escolhida chega ao outro aparelho");
    ok(await v.st(() => { const m = document.querySelector(".ov .modal"); return m.scrollWidth <= m.clientWidth + 1; }), "a janela não rola para o lado");
    await C.page.screenshot({ path: path.join(SHOTS, "prioridades-celular.png") });
    ok(C.errors.filter(e => !/favicon|net::ERR/.test(e)).length === 0, "sem erros no console"); await C.context.close();
  });
  ok(A.errors.filter(e => !/favicon|net::ERR/.test(e)).length === 0, "computador sem erros no console: " + A.errors.slice(0, 2));
  await A.context.close(); R.dev = null;
}
module.exports = { scenarioPrioridades };
