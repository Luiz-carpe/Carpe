// Correção de redação com IA: por texto, por foto, regras da nota, falhas e preservação da nota registrada à mão.
const path = require("path");
const H = require("./harness"); const { Cloud, openDevice, reload, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");
const errorsOf = (dev, cloud) => [...dev.errors, ...cloud.events.filter(e => e.name === "error").map(e => e.msg)].filter(e => !/favicon|net::ERR/.test(e));
const TEXTO = "A leitura é um direito de todos, mas poucos brasileiros têm acesso a ela.\n\n" + "Nesse sentido, o poder público deve ampliar as bibliotecas nas periferias para garantir esse direito. ".repeat(8).trim();
const mkSim = (dev, o) => ev(dev, o => {
  if (!S.simfolders.some(f => f.id === o.folder)) { S.simfolders.push({ id: o.folder, name: o.fname, qn: 2, dur: 60, subjects: [], ranges: [], createdAt: Date.now() }); commit("simfolders"); }
  const s = { id: o.id, folder: o.folder, name: o.name, date: "2026-12-01", qn: 2, dur: 60, q: [{ s: "", r: "c", g: false, c: "", n: "" }, { s: "", r: "e", g: false, c: "", n: "" }], manual: null, files: [], analysis: null, createdAt: Date.now(), ...(o.extra || {}) };
  commitSim(s);
}, o);
const openSim = (dev, id) => ev(dev, id => { go("simulados"); simFolder = SIMS[id].folder; simOpen = id; render(); }, id);
const msg = dev => dev.app.locator("#eaMsg").textContent();

async function scenarioRedacao(browser, files) {
  const cloud = new Cloud();
  const A = await openDevice(browser, cloud, { device: "desktop", name: "pc" }); const u = U(A); R.dev = A; await cloudReady(A);

  section("[pc] redação por texto");
  await mkSim(A, { id: "r1", folder: "fe", fname: "ENEM", name: "1º Simulado ENEM" });
  await step("pede tema e texto suficiente antes de chamar a IA", async () => {
    await openSim(A, "r1"); await u.tap("#essayAI");
    ok(/não é a nota oficial/.test(await u.loc(".ov").textContent()), "a janela avisa que a nota é estimativa");
    await u.tap("#eaGo"); ok(/Informe o tema/.test(await msg(A)), "sem tema, explica o motivo");
    await u.fill("#eaTheme", "Acesso à leitura no Brasil"); await u.fill("#eaText", "Texto curto."); await u.tap("#eaGo");
    ok(/curto demais/.test(await msg(A)) && cloud.aiCalls.length === 0, "texto curto não gasta uso da IA");
  });
  await step("o rascunho sobrevive a fechar o app", async () => {
    await u.fill("#eaText", TEXTO); await sleep(1000); await settle([A]); await reload(A); await cloudReady(A);
    await openSim(A, "r1"); await u.tap("#essayAI");
    ok(await u.loc("#eaText").inputValue() === TEXTO && await u.loc("#eaTheme").inputValue() === "Acesso à leitura no Brasil", "tema e texto voltaram");
  });
  await step("nota estimada nas 5 competências", async () => {
    await u.tap("#eaGo"); await u.waitFor(() => essayAIs(SIMS.r1).length === 1 && !document.querySelector(".ov"));
    const c = await u.st(() => essayAIs(SIMS.r1)[0]); const call = cloud.aiCalls[cloud.aiCalls.length - 1];
    ok(c.comps.map(x => x.n).join() === "160,120,160,200,120" && c.score === 760, "notas em múltiplos de 40, soma 760");
    ok(c.comps.every(x => x.t.length === 1), "trecho inventado pela IA é descartado");
    ok(call.tier === "complex" && call.images.length === 0 && call.prompt.includes("Acesso à leitura no Brasil"), "a IA recebeu tema e texto");
    const t = await u.loc("#essayAIBox").textContent();
    ok(/Nota estimada por IA, não é a nota oficial/.test(t), "o resultado diz que é estimativa");
    ok([1, 2, 3, 4, 5].every(k => t.includes(`Justificativa da competência ${k}.`) && t.includes(`Melhorar a competência ${k}.`)), "justificativa e o que melhorar nas 5");
    ok(await u.st(() => !SIMS.r1.essay && !SIMS.r1.essayDraft), "não cria nota manual e limpa o rascunho");
    await A.page.screenshot({ path: path.join(SHOTS, "redacao-pc.png") });
  });
  await step("gráfico da pasta marca a estimativa", async () => {
    await ev(A, () => { simOpen = null; render(); });
    const t = await u.st(() => document.querySelector("#view").textContent);
    ok(/≈760/.test(t) && /não notas oficiais/.test(t) && /redação ≈ 760 \(estimativa\)/.test(t), "gráfico e lista mostram ≈ 760 como estimativa");
  });

  section("[pc] nota registrada à mão é preservada");
  await step("a correção da IA não altera a nota do corretor", async () => {
    const man = { theme: "Tema antigo", score: 8.5, max: 10, comps: null, fb: "Boa letra", imp: "Usar mais dados", updatedAt: 1 };
    await mkSim(A, { id: "r2", folder: "ff", fname: "FAMERP", name: "1º FAMERP", extra: { essay: man } });
    await openSim(A, "r2"); await u.tap("#essayAI");
    ok(/outra prova/.test(await u.loc(".ov").textContent()), "avisa que o simulado não é do ENEM");
    await u.fill("#eaText", TEXTO); await u.tap("#eaGo"); await u.waitFor(() => essayAIs(SIMS.r2).length === 1);
    ok(await u.st(m => JSON.stringify(SIMS.r2.essay) === m, JSON.stringify(man)), "nota, máximo e comentários idênticos");
    ok(await u.st(() => essayOf(SIMS.r2).score === 8.5), "a nota do corretor continua valendo no gráfico");
    await u.tap("#essayEdit"); await u.fill("#esScore", "9"); await u.ok();
    ok(await u.st(() => SIMS.r2.essay.score === 9 && essayAIs(SIMS.r2).length === 1), "editar a nota não apaga a correção da IA");
  });
  await step("excluir e desfazer", async () => {
    await u.tap("[data-esdel]"); await u.ok(); ok(await u.st(() => essayAIs(SIMS.r2).length === 0 && SIMS.r2.essay.score === 9), "exclui só a correção da IA");
    await u.undo(); await u.waitFor(() => essayAIs(SIMS.r2).length === 1); ok(true, "desfazer traz a correção de volta");
  });

  section("[pc] regras da nota e falhas");
  const corrige = async out => { cloud.essayOut = out; const n = await u.st(() => essayAIs(SIMS.r1).length); await openSim(A, "r1"); await u.tap("#essayAI"); await u.fill("#eaTheme", "Acesso à leitura no Brasil"); await u.fill("#eaText", TEXTO); await u.tap("#eaGo"); return n; };
  await step("tangenciamento e anulação", async () => {
    let n = await corrige({ tangencia: true }); await u.waitFor(n => essayAIs(SIMS.r1).length === n + 1, n);
    ok(await u.st(() => essayAIs(SIMS.r1)[0].comps.map(x => x.n).join() === "160,40,40,200,40"), "tangenciar limita C2, C3 e C5 a 40");
    n = await corrige({ anulacao: "fuga" }); await u.waitFor(n => essayAIs(SIMS.r1).length === n + 1, n);
    ok(await u.st(() => essayAIs(SIMS.r1)[0].score === 0) && /Fuga ao tema/.test(await u.loc("#essayAIBox").textContent()), "fuga ao tema zera e explica");
  });
  await step("resposta incompleta não vira nota", async () => {
    const n = await corrige({ competencias: [{ c: 1, nota: 200, justificativa: "x", melhorar: "y" }] });
    await u.waitFor(() => /formato esperado/.test(document.querySelector("#eaMsg")?.textContent || ""));
    ok(await u.st(n => essayAIs(SIMS.r1).length === n && SIMS.r1.essayDraft.text.length > 100 && !document.querySelector("#eaGo").disabled, n), "avisa, guarda o texto e deixa tentar de novo");
    cloud.essayOut = null; await u.tap(".ov [data-x]");
  });
  await step("fechar a janela não perde a correção", async () => {
    cloud.essayDelay = 900; const n = await corrige(null); await sleep(150); await A.page.keyboard.press("Escape"); await sleep(150);
    ok(/Corrigindo sua redação/.test(await u.loc("#essayAIBox").textContent()), "o cartão mostra que continua");
    await u.waitFor(n => essayAIs(SIMS.r1).length === n + 1 && !/Corrigindo sua/.test(document.querySelector("#essayAIBox").textContent), n); ok(true, "o resultado aparece no cartão");
    const k = await corrige(null); await sleep(150); await u.tap(".ov [data-x]"); await sleep(1100); cloud.essayDelay = 0;
    ok(await u.st(k => essayAIs(SIMS.r1).length === k && !ESRUN, k), "Cancelar interrompe sem salvar nota");
  });

  section("[ipad] redação por foto");
  await settle([A]);
  const B = await openDevice(browser, cloud, { device: "ipad", name: "ipad" }); B.touch = true; const b = U(B); R.dev = B; await cloudReady(B);
  await step("transcreve, deixa conferir e só então corrige", async () => {
    await mkSim(B, { id: "r3", folder: "fe", fname: "ENEM", name: "2º Simulado ENEM", extra: { essayPrompt: { tema: "Os desafios do acesso à leitura no Brasil", genero: "", instrucoes: "", textos: ["Motivador um."] } } });
    await openSim(B, "r3"); await b.tap("#essayAI");
    ok(await b.loc("#eaTheme").inputValue() === "Os desafios do acesso à leitura no Brasil", "tema vem da proposta do simulado");
    await B.app.locator("#eaFile").setInputFiles([{ name: "p1.png", mimeType: "image/png", buffer: files.png }, { name: "p2.bmp", mimeType: "image/bmp", buffer: files.bmp }]);
    await b.tap("#eaGo"); ok(/confira o texto antes/.test(await msg(B)), "não corrige sem transcrever as fotos");
    await b.tap("#eaRead"); await b.waitFor(() => /Confira a transcrição/.test(document.querySelector("#eaMsg").textContent));
    const call = cloud.aiCalls[cloud.aiCalls.length - 1];
    ok(call.images.length === 2 && call.images[1].type === "image/jpeg", "2 páginas enviadas, com formato convertido quando preciso");
    ok(/mais no Brasil poucos tem/.test(await b.loc("#eaText").inputValue()) && /1 trecho\(s\)/.test(await msg(B)), "mantém os erros do aluno e avisa do trecho ilegível");
    await B.page.screenshot({ path: path.join(SHOTS, "redacao-foto-ipad.png") });
    await b.fill("#eaText", (await b.loc("#eaText").inputValue()).replace("[ilegível]", "Assim, todos leem."));
    await b.tap("#eaGo"); await b.waitFor(() => essayAIs(SIMS.r3).length === 1);
    const g = cloud.aiCalls[cloud.aiCalls.length - 1];
    ok(/Assim, todos leem/.test(g.prompt) && /Motivador um/.test(g.prompt) && g.images.length === 0, "corrige o texto conferido, com os textos motivadores");
    await settle([A, B]); ok(await u.st(() => essayAIs(SIMS.r3)[0]?.score === 760), "o computador recebe a correção");
  });
  await step("foto sem redação legível", async () => {
    cloud.essayText = ""; await b.tap("#essayAI"); await B.app.locator("#eaFile").setInputFiles([{ name: "x.png", mimeType: "image/png", buffer: files.png }]);
    await b.tap("#eaRead"); await b.waitFor(() => /mais nítida/.test(document.querySelector("#eaMsg").textContent)); cloud.essayText = undefined;
    ok(await b.loc("#eaRead").isEnabled() && await B.app.locator("#eaThumbs .thumb").count() === 1, "explica e mantém a foto para tentar de novo"); await b.tap(".ov [data-x]");
  });

  section("[celular] cabe na tela");
  const C = await openDevice(browser, cloud, { device: "phone", name: "cel" }); C.touch = true; const c = U(C); R.dev = C; await cloudReady(C);
  await step("cartão e janela no celular", async () => {
    await openSim(C, "r3"); const over = () => ev(C, () => document.documentElement.scrollWidth - innerWidth);
    ok(await over() <= 0, "resultado sem rolagem lateral");
    await C.app.locator("#essayAIBox").screenshot({ path: path.join(SHOTS, "redacao-cel.png") });
    await c.tap("#essayAI"); ok(await over() <= 0 && await ev(C, () => { const m = document.querySelector(".modal"); return m.scrollWidth <= m.clientWidth + 1; }), "janela sem rolagem lateral");
  });
  for (const d of [A, B, C]) { const e = errorsOf(d, cloud); ok(!e.length, `sem erros no console (${d.name})` + (e.length ? ": " + e.slice(0, 3).join(" | ") : "")); await d.context.close(); }
}
module.exports = { scenarioRedacao };
