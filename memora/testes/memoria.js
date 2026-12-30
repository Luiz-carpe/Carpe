// Memória da IA: o que o aluno escreve e o que a IA aprende entram nos pedidos, sincronizam e podem ser desfeitos.
const path = require("path"), fs = require("fs");
const H = require("./harness"); const { Cloud, openDevice, reload, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");
async function scenarioMemoria(browser) {
  fs.mkdirSync(SHOTS, { recursive: true });
  const cloud = new Cloud(); const base = cloud.ai; let learn = [];
  cloud.ai = (a, c) => { const r = base(a, c); if (r.json && /campo "memoria"/.test(a.prompt)) r.json.memoria = learn; return r; };
  const A = await openDevice(browser, cloud, { device: "ipad", name: "ipad" }); const u = U(A); A.touch = true; R.dev = A; await cloudReady(A);
  const last = () => cloud.aiCalls[cloud.aiCalls.length - 1].prompt;
  const cards = async txt => { const n = cloud.aiCalls.length; await u.go("ia"); await u.tap('#iaTabs [data-t="gerar"]'); await u.fill("#aiPrompt", txt); await u.tap("#aiGo"); await u.waitFor(() => !genBusy && GEN.length > 0); ok(cloud.aiCalls.length === n + 1, "um pedido à IA"); };

  section("[ipad] memória da IA");
  await step("sem memória, o pedido continua como antes", async () => { await cards("cartões de ecologia"); ok(!/MEMÓRIA SOBRE O ESTUDANTE/.test(last()), "nenhum bloco de memória"); });
  await step("o que o aluno escreve entra no pedido seguinte", async () => {
    await u.tap('#iaTabs [data-t="memoria"]'); await u.tap("#memAdd"); ok(await u.st(() => S.memory.length) === 0, "vazio não é guardado");
    await u.fill("#memNew", "Quero Medicina na Famerp"); await u.pick("#memKind", "objetivo"); await u.tap("#memAdd"); await u.waitFor(() => S.memory.length === 1);
    await u.fill("#memNew", "quero medicina na FAMERP."); await u.tap("#memAdd"); ok(await u.st(() => S.memory.length) === 1, "repetido não entra");
    learn = [{ tipo: "preferencia", texto: "Prefere exemplos clínicos nos cartões", substitui: "" }, { tipo: "x", texto: "Quero Medicina na Famerp" }, { tipo: "sobre", texto: "terceiro item, além do limite" }];
    await cards("gosto de exemplos clínicos, cartões de genética"); ok(/MEMÓRIA SOBRE O ESTUDANTE/.test(last()) && last().includes("Quero Medicina na Famerp"), "a IA recebeu a memória");
  });
  await step("a IA guarda o que aprendeu, avisa e deixa desfazer", async () => {
    ok(await u.st(() => S.memory.filter(x => x.by === "ia").map(x => x.k + x.t).join()) === "preferenciaPrefere exemplos clínicos nos cartões", "um item novo, sem repetir");
    await u.waitFor(() => /guardou na memória/.test(document.querySelector(".toast")?.textContent || "")); await u.tap("[data-undo]");
    ok(await u.st(() => S.memory.length) === 1, "desfazer retira");
    await cards("gosto de exemplos clínicos, cartões de botânica"); ok(await u.st(() => S.memory.length) === 2, "guardou de novo");
  });
  await step("a IA atualiza só o que ela mesma guardou", async () => {
    const ids = await u.st(() => ({ ia: S.memory.find(x => x.by === "ia").id, eu: S.memory.find(x => x.by === "eu").id }));
    ok(last().includes('"memoria"') && !new RegExp(ids.eu + " =").test(last()), "o item do aluno não é oferecido para troca");
    learn = [{ tipo: "preferencia", texto: "Prefere cartões curtos", substitui: ids.ia }, { tipo: "objetivo", texto: "Tentativa de troca", substitui: ids.eu }];
    await cards("agora quero cartões curtos"); 
    ok(await u.st(i => S.memory.find(x => x.id === i.ia).t === "Prefere cartões curtos" && S.memory.find(x => x.id === i.eu).t === "Quero Medicina na Famerp", ids), "trocou o dela e preservou o do aluno");
    learn = [];
  });
  await step("apagar, restaurar e não aprender de novo o que foi apagado", async () => {
    await u.tap('#iaTabs [data-t="memoria"]');
    await ev(A, () => { const x = S.memory.find(y => y.t === "Tentativa de troca"); document.querySelector(`[data-mem="${x.id}"] [data-mdel]`).click(); });
    ok(await u.st(() => S.memory.length) === 2, "apagado");
    learn = [{ tipo: "objetivo", texto: "tentativa de TROCA" }]; await cards("cartões de zoologia"); learn = [];
    ok(await u.st(() => S.memory.length) === 2, "a IA não guarda de novo");
    await ev(A, () => { trashRestore(S.trash.find(e => e.kind === "memory")); render(); }); ok(await u.st(() => S.memory.length) === 3, "volta pela lixeira");
  });
  await step("rotina: aprende horários, e o retrato dos dados aparece nos cartões", async () => {
    await ev(A, () => { S.exams.push({ id: "x", name: "FAMERP", date: dkey(new Date(Date.now() + 20 * 864e5)), tasks: [] }); commit("exams"); S.errors.push({ id: "e", source: "manual", subject: "Física", topic: "Cinemática", kind: "erro", createdAt: 1 }); commit("errors"); });
    learn = [{ tipo: "sobre", texto: "Tem aula de manhã até 12h30" }]; await ev(A, () => { aiPlanner(); }); await u.waitFor(() => !!document.querySelector("#plPref")); await u.fill("#plPref", "Aula de manhã até 12h30"); await u.ok(); await u.waitFor(() => S.memory.some(x => /12h30/.test(x.t)));
    ok(last().includes("Quero Medicina na Famerp") && last().includes('"""Aula de manhã até 12h30"""'), "a rotina recebeu memória e preferências");
    await u.tap(".ov [data-x]"); learn = []; await cards("cartões de física"); ok(/Próximas provas: FAMERP \(em 20 dias\)/.test(last()) && /Onde mais erra.*Física \(/.test(last()) && last().includes("12h30"), "provas, erros e horário no pedido");
  });
  await step("redação: orientações anteriores entram, notas antigas não", async () => {
    await ev(A, () => { const c = i => ({ n: 120, j: "motivo", m: "Detalhe o agente " + i, t: [] }); SIMS.r = { id: "r", folder: "f", name: "ENEM", qn: 1, dur: 1, q: [], files: [], createdAt: 1, essayAI: [{ id: "c", at: 1, theme: "Tema velho", text: "x", score: 987, comps: [1, 2, 3, 4, 5].map(c) }] }; });
    const t = await u.st(() => essayMemory(SIMS.r)); ok(/Detalhe o agente 5/.test(t) && !/987|120/.test(t) && /só pelo texto de agora/.test(t), "sem as notas antigas");
    await ev(A, async () => { await essayTranscribe(await getAI(), [], undefined); }); ok(!/MEMÓRIA|Orientações dadas/.test(last()), "a transcrição não recebe memória");
    await ev(A, () => { delete SIMS.r; });
  });
  await step("fica na nuvem, chega em outro aparelho e no backup", async () => {
    await settle([A]); const B = await openDevice(browser, cloud, { device: "phone", name: "fone" }); await cloudReady(B); const n = await u.st(() => S.memory.length);
    ok(await ev(B, () => S.memory.length) === n && n === 4, "o celular recebeu os " + n + " itens");
    await reload(A); await cloudReady(A); ok(await u.st(() => S.memory.length) === n, "continua depois de reabrir");
    ok(await u.st(() => { const o = JSON.stringify(backupObj()); S.memory = []; commit("memory"); importBackupText(o); return S.memory.length; }) === n, "volta pelo backup");
    for (const [D, name] of [[A, "ipad"], [B, "celular"]]) { await ev(D, () => { go("ia"); iaTab = "memoria"; render(); document.querySelector(".toast")?.remove(); }); await sleep(500); ok(await ev(D, () => document.documentElement.scrollWidth <= innerWidth), name + ": cabe na largura"); await D.page.screenshot({ path: path.join(SHOTS, `memoria-${name}.png`) }); }
    ok(!B.errors.filter(e => !/favicon|net::ERR/.test(e)).length, "sem erros no celular"); await B.context.close();
  });
  await step("desligada, nada é enviado nem aprendido", async () => {
    await u.tap("#memOn"); await u.waitFor(() => S.settings.memOff); learn = [{ tipo: "sobre", texto: "Não deve entrar" }]; await cards("cartões de química");
    ok(!/MEMÓRIA SOBRE|"memoria"/.test(last()) && await u.st(() => S.memory.length) === 4 && await u.st(() => essayMemory(null)) === "", "pedido limpo");
  });
  const errs = [...A.errors, ...cloud.events.filter(e => e.name === "error").map(e => e.msg)].filter(e => !/favicon|net::ERR/.test(e)); ok(!errs.length, "sem erros " + errs.join(" | "));
  await A.context.close();
}
module.exports = { scenarioMemoria };
