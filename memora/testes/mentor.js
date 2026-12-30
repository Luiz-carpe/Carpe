// Mentor: usa os dados do app, sugere sem mudar nada sozinho, acompanha o combinado e não perde a conversa.
const path = require("path"), fs = require("fs");
const H = require("./harness"); const { Cloud, openDevice, reload, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");
async function scenarioMentor(browser) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const cloud = new Cloud(), base = cloud.ai; let reply = {}, delay = 0;
  cloud.ai = (a, c) => /Você é o mentor de estudos do Memora/.test(a.prompt) ? { json: reply, delay } : base(a, c);
  const A = await openDevice(browser, cloud, { device: "ipad", name: "ipad" }); const u = U(A); A.touch = true; R.dev = A; await cloudReady(A);
  const last = () => cloud.aiCalls.at(-1).prompt, facts = () => JSON.parse(last().match(/DADOS DO APP \(.*?\): (\{.*\})$/m)[1]);
  const shot = async (D, n) => { await sleep(500); ok(await ev(D, () => document.documentElement.scrollWidth <= innerWidth), n + ": cabe na largura"); await D.page.screenshot({ path: path.join(SHOTS, `mentor-${n}.png`) }); };
  const done = n => u.waitFor(n => S.mentor.length === n && !MENT.ctl, n);

  section("[ipad] mentor de estudos");
  await step("abre sem dados e sem chamar a IA", async () => {
    const n = cloud.aiCalls.length; await u.go("mentor"); ok(await u.st(() => /Nenhuma prova cadastrada/.test(document.querySelector("#mentLog").textContent)), "diz o que falta cadastrar"); ok(cloud.aiCalls.length === n, "nenhum pedido à IA");
    await u.tap("#mentGo"); ok(await u.st(() => S.mentor.length) === 0, "vazio não é enviado");
  });
  await step("recebe os dados reais do aluno", async () => {
    await ev(A, () => { const d = n => dayBack(n);
      ["Biologia", "Física"].forEach(ensureSubject);
      S.exams.push({ id: "x", name: "FAMERP", date: dkey(new Date(Date.now() + 20 * 864e5)), tasks: [] });
      S.sessions.push({ id: "a", subject: "Biologia", date: d(1), dur: 7200 }, { id: "b", subject: "Física", date: d(2), dur: 1800 }, { id: "c", subject: "Física", date: d(9), dur: 3600 });
      S.errors.push({ id: "e", source: "manual", subject: "Física", topic: "Cinemática", kind: "erro", reason: "calculo", createdAt: 1 }); S.agenda.push({ id: "k", day: 2, start: "14:00", end: "15:00", subject: "Biologia", title: "Genética" });
      S.memory.push({ id: "m", k: "sobre", t: "Treino à noite", by: "eu", at: 1 }); commit("exams", "sessions", "errors", "agenda", "memory"); render(); });
    ok(await u.st(() => /Faltam 20 dias para FAMERP/.test(document.querySelector("#mentLog").textContent) && /2h30 de estudo em 7 dias/.test(document.querySelector("#mentLog").textContent)), "resumo inicial com prova e tempo"); await shot(A, "inicio-ipad");
    reply = { resposta: "Faltam 20 dias para a FAMERP e Física é onde você mais ganha nota.\n\n- 50 min de cinemática, só questões\n- Anote o motivo de cada erro <b>x</b>", acoes: [
      { tipo: "pendencia", texto: "20 questões de cinemática", materia: "Física", prazo: "2020-01-01", prioridade: "alta" }, { tipo: "bloco", dia: 2, inicio: "14:30", fim: "15:30", materia: "Física", titulo: "Física: cinemática" },
      { tipo: "bloco", dia: 9, inicio: "14:30", fim: "15:30" }, { tipo: "bloco", dia: 1, inicio: "18:00", fim: "17:00" }, { tipo: "apagar tudo" }, { tipo: "revisar" }, { tipo: "foco", materia: "Física", minutos: 500 }], memoria: [{ tipo: "sobre", texto: "Tem aula de manhã" }] };
    await u.tap("[data-ask]"); await done(2); const f = facts();
    ok(f.provas[0].faltamDias === 20 && f.estudo.ultimos7dias === "2h30" && f.estudo.seteDiasAnteriores === "1h00" && f.prioridades[0].materia === "Física" && f.motivosDosErros["Erro de cálculo"] === 1, "provas, tempo, prioridade e motivo dos erros");
    ok(last().includes("Treino à noite") && /ESTUDANTE: O que eu estudo agora\?/.test(last()), "memória e pergunta no pedido");
  });
  await step("sugestões são conferidas e nada muda sozinho", async () => {
    const a = await u.st(() => S.mentor.at(-1).acts); ok(a.map(x => x.k).join() === "task,block,focus" && a[0].due === "" && a[2].min === 90, "descarta as impossíveis e corrige as exageradas");
    ok(await u.st(() => S.tasks.length === 0 && S.agenda.length === 1), "nada foi criado"); ok(await u.st(() => /bate com Genética/.test(document.querySelector("#mentLog").textContent) && !document.querySelector("#mentLog .mtx b")), "avisa o choque de horário e não interpreta HTML");
    ok(await u.st(() => S.memory.some(x => x.t === "Tem aula de manhã")), "aprende o que o aluno contou"); await shot(A, "conversa-ipad");
  });
  await step("aceitar, desfazer e acompanhar o combinado", async () => {
    await u.waitFor(() => !document.querySelector(".toast [data-undo]"), null, 15000).catch(() => {});
    await u.tap('[data-act$=":0"]'); ok(await u.st(() => S.tasks.length === 1 && S.tasks[0].from === "mentor" && S.tasks[0].subject === "Física"), "vira pendência");
    await u.tap("[data-undo]"); ok(await u.st(() => S.tasks.length === 0 && !!document.querySelector('[data-act$=":0"]')), "desfazer retira e o botão volta");
    await u.tap('[data-act$=":0"]'); await u.tap('[data-act$=":1"]'); ok(await u.st(() => S.tasks.length === 1 && S.agenda.length === 2 && document.querySelectorAll("[data-act]").length === 1), "pendência e bloco criados uma vez");
    await ev(A, () => setTaskStatus(S.tasks[0], "done")); reply = { resposta: "Boa, você cumpriu.", acoes: [] };
    await u.fill("#mentIn", "Terminei as questões"); await u.tap("#mentGo"); await done(4);
    ok(facts().combinadosComOMentor[0].feita === true && /MENTOR: Faltam 20 dias[\s\S]*\[aceita\]/.test(last()) && await u.st(() => document.querySelector("#mentIn").value === ""), "ele sabe o que foi cumprido e lembra da conversa");
  });
  await step("erro, parar e sair no meio não perdem a pergunta", async () => {
    cloud.inject("ai", "rate_limited"); await u.fill("#mentIn", "E a redação?"); await u.tap("#mentGo"); await u.waitFor(() => !!document.querySelector("#mentRetry"));
    ok(await u.st(() => S.mentor.length === 5 && /limite de uso/.test(document.querySelector("#mentLog").textContent)), "mostra o motivo e guarda a pergunta");
    delay = 1500; await u.tap("#mentRetry"); await u.waitFor(() => document.querySelector("#mentGo").textContent === "Parar"); await u.fill("#mentIn", "rascunho"); await u.tap("#mentGo"); await u.waitFor(() => /interrompida/.test(document.querySelector("#mentLog").textContent));
    ok(await u.st(() => S.mentor.length === 5 && document.querySelector("#mentIn").value === "rascunho"), "parar funciona e o rascunho fica");
    delay = 0; await settle([A]); await reload(A); await cloudReady(A); await u.go("mentor"); await u.tap("#mentRetry"); await done(6); ok(true, "depois de reabrir, responde à pergunta pendente");
  });
  await step("ficha: colégio, rotina e provas entram em todo pedido", async () => {
    await ev(A, () => document.querySelector("#view [data-ficha]").click()); await u.fill('[data-f="provas"]', "Famerp e ENEM"); await u.fill('[data-f="colegio"]', "Aula das 7h às 12h30"); await shot(A, "ficha-ipad"); await u.ok();
    ok(await u.st(() => ficha().colegio === "Aula das 7h às 12h30" && fichaN() === 2), "salva");
    reply = { resposta: "Anotado.", acoes: [{ tipo: "ficha", campo: "colegio", texto: "aula das 7h às 12h30" }, { tipo: "ficha", campo: "x", texto: "y" }, { tipo: "ficha", campo: "colegio", texto: "Simulado todo sábado" }] };
    await u.fill("#mentIn", "Tem simulado todo sábado"); await u.tap("#mentGo"); await done(8);
    const f = facts().fichaDoEstudante; ok(f.provasQueQuer === "Famerp e ENEM" && f.colegio.includes("12h30") && f.rotinaPessoal === "não informado", "o mentor recebe a ficha");
    ok(await u.st(() => S.mentor.at(-1).acts.length === 1 && !/sábado/.test(ficha().colegio)), "só sugere o que é novo, sem gravar sozinho");
    await u.tap('[data-act$=":0"]:not([disabled])'); ok(await u.st(() => ficha().colegio === "Aula das 7h às 12h30\nSimulado todo sábado"), "um toque acrescenta"); await u.tap("[data-undo]"); ok(await u.st(() => ficha().colegio === "Aula das 7h às 12h30"), "desfazer devolve");
    await ev(A, () => { aiPlanner(); }); await u.waitFor(() => !!document.querySelector("#plPref")); await u.ok(); await u.waitFor(() => /blocos/.test(document.querySelector(".ov [data-ok]").textContent)); ok(/Aula das 7h às 12h30/.test(last()), "a rotina com IA também usa"); await u.tap(".ov [data-x]");
  });
  await step("celular recebe a conversa; nova conversa vai para a lixeira", async () => {
    await settle([A]); const B = await openDevice(browser, cloud, { device: "phone", name: "fone" }); await cloudReady(B); await ev(B, () => go("mentor")); ok(await ev(B, () => S.mentor.length) === 8, "mesma conversa no celular");
    await sleep(700); await ev(B, () => window.scrollTo(0, 0)); await shot(B, "celular"); ok(!B.errors.filter(e => !/favicon|net::ERR/.test(e)).length, "sem erros no celular"); await B.context.close();
    await u.tap("#mentClear"); ok(await u.st(() => S.mentor.length) === 0, "conversa nova"); await u.tap("[data-undo]"); ok(await u.st(() => S.mentor.length) === 8, "desfazer traz de volta");
    ok(await u.st(() => { const o = JSON.stringify(backupObj()); S.mentor = []; commit("mentor"); importBackupText(o); return S.mentor.length; }) === 8, "volta pelo backup");
    ok(await u.st(() => { for (let i = 0; i < 60; i++) mentPush({ id: "z" + i, by: i % 2 ? "ia" : "eu", t: "m" + i, at: Date.now() + i }); return S.mentor.length === 40 && mentLast().t === "m59"; }), "guarda só as 40 mais recentes");
  });
  const errs = [...A.errors, ...cloud.events.filter(e => e.name === "error").map(e => e.msg)].filter(e => !/favicon|net::ERR/.test(e)); ok(!errs.length, "sem erros " + errs.join(" | "));
  await A.context.close();
}
module.exports = { scenarioMentor };
