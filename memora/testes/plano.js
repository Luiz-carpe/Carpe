// Plano do ano: rotina e meta que seguem a semana, blocos que viram missão, foco pelos simulados, livros, pendências agendadas e provas com data estimada.
const path = require("path"), fs = require("fs");
const H = require("./harness"); const { Cloud, openDevice, reload, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");
/* relógio falso: o app abre sempre nesta data (uma quarta-feira) */
const relogio = iso => `(() => { const D = Date, off = new D("${iso}").getTime() - D.now(); class F extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + off); } static now() { return D.now() + off; } } window.Date = F; })();`;
/* quatro semanas a partir da segunda-feira de hoje: duas de aula, uma de prova e uma de folga. Roda dentro da página */
const planoExemplo = () => {
  const m = weekKey(dkey()), d = n => dayAdd(m, n), sem = (i, x) => ({ id: "s" + i, k: "sem", n: "S" + i, from: d(i * 7 - 7), to: d(i * 7 - 1), tipo: "normal", set: "aula", top: {}, livros: ["", ""], red: ["", ""], sab: "", marcos: [], ...x });
  S.plan = [{ id: "cfg", k: "cfg", name: "Plano de exemplo", core: ["Física", "Química", "Biologia", "Matemática"], mix: { enem: 2, fuvest: 1 } },
    { id: "fa", k: "fase", n: "Fase 1", name: "Base", from: d(0), to: d(13), aim: "enem" }, { id: "fb", k: "fase", n: "Fase 2", name: "Reta final", from: d(14), to: d(27), aim: "media" },
    { id: "aula", k: "rot", name: "Semana de aulas" }, { id: "prova", k: "rot", name: "Semana de prova" }, { id: "folga", k: "rot", name: "Folga" },
    sem(1, { top: { Física: "Ondas", Química: "Gases", Biologia: "Genética" }, tag: { Física: "cai muito" }, livros: ["Livro um", "Livro dois"], red: ["Carta", "Artigo"], sab: "Simulado 1", marcos: ["Conferir a inscrição"] }),
    sem(2, { top: { Física: "Óptica", Química: "Soluções" }, livros: ["Livro um", ""], red: ["Dissertação", ""] }), sem(3, { tipo: "prova", set: "prova", guia: "Só erros e fórmulas" }), sem(4, { tipo: "folga", set: "folga" }),
    { id: "dl", k: "dia", date: d(8), name: "Feriado", free: "13:00" },
    { id: "l1", k: "livro", t: "Livro um", a: "Autora", p: "Fuvest", from: d(0), to: d(13), onde: "Mochila" }, { id: "l2", k: "livro", t: "Livro atrasado", from: d(-20), to: d(-3) }, { id: "l3", k: "livro", t: "Livro três", from: d(14), to: d(20) }];
  const b = (id, day, start, end, role, title, sets) => ({ id, day, start, end, role, title, subject: "", sets }), A = ["aula"], AP = ["aula", "prova"];
  S.agenda = [...[0, 1, 2, 3, 4].flatMap(n => [b("ca" + n, n, "06:20", "06:40", "cartoes", "", AP), b("au" + n, n, "07:00", "12:00", "aula", "Aulas", AP), b("li" + n, n, "20:00", "20:30", "mochila", "", A)]),
    ...[0, 2, 4].flatMap(n => [b("re" + n, n, "14:00", "15:00", "revisao", "Revisão das aulas", A), b("fo" + n, n, "16:30", "17:30", "foco", "", AP)]),
    b("tr", 1, "18:30", "19:30", "treino", "Treino", A), b("r1", 3, "15:00", "16:00", "red1", "1ª redação da semana", A), b("si", 5, "14:00", "18:00", "simulado", "Simulado de sábado", A), b("lv", 5, "19:00", "22:00", "livre", "Noite livre", A),
    b("co", 6, "09:00", "10:30", "correcao", "Correção", A), b("r2", 6, "16:00", "17:00", "red2", "2ª redação da semana", A), { id: "pr", day: 1, start: "13:30", end: "14:30", subject: "Inglês", title: "Aula de inglês" }];
  S.exams = [{ id: "ex", name: "Prova Exemplo, 2ª fase", date: d(18), until: d(19), est: 1, start: "13:00", end: "18:00", tasks: [] }];
};

/* três partes com contas separadas, ao mesmo tempo */
async function scenarioPlano(browser) {
  fs.mkdirSync(SHOTS, { recursive: true }); section("[ipad e celular] plano do ano: rotina e missão, semanas e foco, horários e mentor");
  await Promise.all([rotina, semanas, horarios].map(async (parte, i) => {
    const cloud = new Cloud(), A = await openDevice(browser, cloud, { device: "ipad", name: "ipad" + i, init: relogio("2030-05-08T16:40:00") }); A.touch = true; const u = U(A); await cloudReady(A);
    const limpa = () => ev(A, () => document.querySelectorAll(".toast").forEach(t => t.remove())), view = s => u.st(s => document.querySelector(s || "#view")?.textContent.replace(/\s+/g, " ") || "", s), dia = n => u.st(n => dayAdd(weekKey(dkey()), n), n);
    const undo = async () => { await u.undo(); await sleep(60); }, aviso = () => u.st(() => document.querySelector(".toast")?.textContent || ""), foto = n => A.page.screenshot({ path: path.join(SHOTS, `plano-${n}.png`) });
    await ev(A, () => { ["Física", "Química", "Biologia", "Matemática", "Inglês", "Redação"].forEach(ensureSubject); commit("settings"); }); const monta = async () => { await ev(A, planoExemplo); await ev(A, () => { commit("plan", "agenda", "exams"); render(); }); }; if (i) await monta();
    await parte({ browser, cloud, A, u, limpa, view, dia, undo, aviso, foto, monta });
    const errs = [...A.errors, ...cloud.events.filter(e => e.name === "error").map(e => e.msg)].filter(e => !/favicon|net::ERR/.test(e)); ok(!errs.length, `parte ${i + 1} sem erros ` + errs.join(" | ")); await A.context.close();
  }));
}
/* dois simulados corrigidos: Física é a maior perda e Química, a segunda */
const simulados = () => {
  const q = (s, c, r) => ({ s, c, r, g: false, n: "" }), mk = (id, n, L) => { SIMS[id] = { id, folder: "f1", name: "Simulado " + n, date: dayBack(n), qn: L.length, dur: 60, manual: null, files: [], analysis: null, createdAt: Date.now() - n, q: L }; commitSim(SIMS[id]); };
  mk("s2", 2, [q("Física", "Lei de Snell", "e"), q("Física", "Espelhos", "e"), q("Química", "Mol", "e"), q("Biologia", "DNA", "c")]); mk("s1", 1, [q("Física", "Lentes", "e"), q("Química", "Rendimento", "c"), q("Biologia", "DNA", "c"), q("Matemática", "Média", "c")]); render();
};

async function rotina({ A, u, limpa, view, undo, aviso, monta }) {
  await step("criar, ajustar, excluir e trazer de volta", async () => {
    await u.go("plano"); ok(/Ainda não há um plano/.test(await view()), "sem plano, a tela explica e oferece criar");
    await u.tap("#plNew"); await u.fill("#npName", "Meu ano"); await u.fill("#npFrom", "2030-05-08"); await u.fill("#npTo", "2030-07-28"); await u.ok();
    ok(await u.st(() => { const w = planWeeks(); return w.length === 12 && w[0].from === "2030-05-06" && w.at(-1).to === "2030-07-28" && planCfg().core.join() === "Física,Química,Biologia,Matemática"; }), "12 semanas de segunda a domingo, com as quatro matérias principais");
    ok(/S1 · 6 a 12 de maio/.test(await view("#planWeek")) && await u.st(() => document.querySelectorAll("[data-pw]").length === 12), "a semana de hoje abre e o ano inteiro aparece");
    await u.tap("#plEdit"); await u.fill("#pcName", "Meu 2030"); await u.fill('[data-mix="ufg"]', "3"); await u.ok(); ok(await u.st(() => planCfg().name === "Meu 2030" && planCfg().mix.ufg === 3), "nome e peso das provas");
    await limpa(); await u.tap("#plEdit"); await u.tap(".ov [data-del]"); await u.ok(); ok(await u.st(() => !S.plan.length && S.trash.some(t => t.kind === "plan")), "excluir vai para a lixeira"); await undo(); ok(await u.st(() => planWeeks().length === 12 && planCfg().name === "Meu 2030"), "desfazer traz tudo de volta");
  });
  await step("rotina e meta seguem a semana, o dia livre e a prova", async () => {
    await monta(); const r = await u.st(() => { const m = weekKey(dkey()), d = n => dayAdd(m, n), ids = n => blocksOn(d(n)).map(b => b.id).join(); return { g: [0, 1, 2, 3, 4, 5, 6].map(n => goalOn(d(n))), qua: ids(2), livre: ids(8), dom2: ids(13), prova: ids(14), ex: ids(18), depois: ids(20), folga: ids(21), desc: [13, 18, 21, 2].map(n => isRest(d(n))), fora: goalOn(d(40)), fixa: S.settings.goalMin }; });
    ok(r.g.join() === "140,80,140,80,140,240,150", "meta de cada dia = soma dos blocos de estudo: " + r.g.join()); ok(r.qua === "ca2,au2,re2,fo2,li2", "quarta de aula"); ok(r.livre === "ca1,au1,pr", "dia livre a partir das 13h: some o que é da rotina e fica o bloco próprio");
    ok(r.dom2 === "", "sem simulado nem 2ª redação, o domingo fica vazio"); ok(r.prova === "ca0,au0,fo0", "semana de prova usa a rotina dela"); ok(r.ex === "ex-ex" && r.depois === "" && r.folga === "", "dia de prova só tem a prova; o dia seguinte e a folga ficam limpos");
    ok(r.desc.join() === "true,true,true,false" && r.fora === r.fixa, "dia sem bloco de estudo é descanso; fora do plano vale a meta fixa");
    ok(await u.st(() => [autoAim(), aimMix().map(x => x.join(":")).join()].join("|")) === "enem|enem:2,fuvest:1", "a fase escolhe a prova em que o Mapa mira e o plano diz quanto cada uma conta");
  });
  await step("Painel e Missão mostram a semana", async () => {
    await u.go("painel"); const t = await view(); ok(/Fase 1 · S1/.test(t) && /Foco de quarta/.test(t) && /meta 2h20/.test(t) && /· estimada/.test(t), "faixa da semana, meta do dia e prova com data estimada");
    await u.go("missao"); const L = await u.st(() => buildMission().map(m => m.id + (m.now ? "*" : m.late ? "-" : "")).join());
    ok(L === "b-fo2*,b-li2,b-ca2-,b-re2-", "o bloco de agora vem primeiro e o que já passou vai para o fim: " + L); ok(await u.st(() => document.querySelector(".mrow").classList.contains("now") && /agora/.test(document.querySelector(".mrow").textContent) && !/Aulas/.test(document.querySelector(".mission").textContent)), "aula não vira item da missão");
  });
  await step("bloco com cronômetro se marca sozinho", async () => {
    await u.tap('[data-m="b-fo2"] [data-mopen]'); await sleep(350); await u.tap('[data-m="b-fo2"] [data-mgo]'); await sleep(600);
    ok(await u.st(() => focusOn && S.timer.running && S.timer.pomoMin === 60 && S.timer.blk.id === "fo2"), "Começar abre o foco com os 60 min do bloco"); await ev(A, () => { S.timer.startedAt -= 50 * 60000; }); await u.tap('#focus [data-f="stop"]'); await sleep(100);
    ok(await u.st(() => S.sessions.length === 1 && S.sessions[0].blk === "fo2" && blkDone(S.agenda.find(b => b.id === "fo2"), dkey()) && !S.timer.blk), "50 de 60 min registrados: o bloco fica feito"); await u.go("missao"); await sleep(350);
  });
  await step("marcar sem cronômetro oferece somar as horas", async () => {
    await limpa(); await u.tap('[data-bdone="re2"]'); ok(/Somar 1h00/.test(await aviso()) && await u.st(() => S.sessions.length === 1), "pergunta antes de somar"); await undo();
    ok(await u.st(() => { const s = S.sessions.at(-1); return S.sessions.length === 2 && s.dur === 3600 && s.blk === "re2" && new Date(s.start).getHours() === 14; }), "um toque soma 1h às 14h"); await limpa(); await u.tap('[data-bdone="re2"]'); await u.tap('[data-bdone="re2"]'); ok(!/Somar/.test(await aviso()), "não soma duas vezes");
    await limpa(); await u.tap('[data-bdone="li2"]'); ok(!/Somar/.test(await aviso()), "leitura não conta como estudo cronometrado");
  });
  await step("revisar pelos cartões do bloco", async () => {
    await ev(A, () => { S.decks = [{ id: "d1", name: "Pasta", subject: "Biologia", createdAt: 1 }]; CARDS.c1 = Object.assign(newCard("d1", "Frente", "Verso"), { id: "c1", reps: 2, ok: 2, ivl: 3, due: Date.now() - 1000 }); commit("decks"); commitCard(CARDS.c1); render(); });
    ok(await u.st(() => /1 cartão para hoje/.test(buildMission().find(m => m.id === "b-ca2").sub) && !buildMission().some(m => m.id === "cards")), "o bloco de cartões substitui o item avulso"); await limpa(); await u.tap('[data-m="b-ca2"] [data-mopen]'); await sleep(350); await u.tap('[data-m="b-ca2"] [data-mgo]');
    await ev(A, () => { S.timer.startedAt -= 5 * 60000; }); await u.tap("#show"); await u.tap(".rate button >> nth=2"); await sleep(500); ok(await u.st(() => !S.timer.running && S.sessions.some(s => s.blk === "ca2") && blkDone(S.agenda.find(b => b.id === "ca2"), dkey())), "o tempo entra e o bloco fica feito quando a revisão acaba");
  });
  await step("descanso do plano não quebra a sequência", async () => {
    ok(await u.st(() => { const old = S.sessions, k = n => dayBack(n); S.sessions = [0, 2].map(n => ({ id: "q" + n, subject: "Física", date: k(n), start: Date.now(), dur: 600 })); const seg = S.agenda.filter(b => b.day === 1), a = streak(); seg.forEach(b => { b.day = 9; }); const r = [a, streak(), studyRuns(dayTotals()).best]; seg.forEach(b => { b.day = 1; }); S.sessions = old; return r.join(); }) === "1,2,2", "com a terça livre, segunda e quarta contam seguidas");
  });
}

async function semanas({ A, u, limpa, view, dia, undo, aviso, foto }) {
  await step("o foco sai dos dois últimos simulados", async () => {
    await limpa(); await u.go("plano"); ok(/Estudo geral/.test(await view("#planWeek")), "sem simulado, estudo geral");
    await ev(A, simulados);
    ok(/Escolher o foco/.test(await view("#planWeek")), "com dois corrigidos, pede para escolher"); await u.tap("#pwFoco"); ok(/Simulado 1 e Simulado 2/.test(await view(".ov")) && /Física: 3 em 3/.test(await view(".ov")), "mostra de onde vem a sugestão");
    await sleep(600); await foto("foco"); ok(await u.st(() => document.querySelector('[data-fd="0"] select').value) === "Física", "a maior perda vem primeiro"); await u.pick('[data-fd="2"] select', "Química"); await u.fill('[data-fd="2"] input', "Estequiometria"); await u.ok();
    ok(await u.st(() => planWeek().foco[2].s === "Química") && /Química/.test(await view("#planWeek")), "a escolha dele fica no plano"); await u.go("horarios"); ok(/Foco: Química/.test(await view('[data-blk="fo2"]')) && /Estequiometria/.test(await view('[data-blk="fo2"]')), "e aparece nos Horários");
    ok(await u.st(() => { const o = focoSuggest(planWeek(dayAdd(dkey(), 7))); return Object.values(o).some(f => f.s === "Biologia" || f.s === "Matemática"); }), "na semana seguinte, matéria principal que ficou de fora volta");
  });
  await step("assuntos: concluir, trocar e editar a semana", async () => {
    await limpa(); await u.go("plano"); await u.tap('[data-ptop="Física"] [data-tok]'); ok(await u.st(() => !!planWeek().ok.Física), "marcar como estudado"); await u.tap('[data-ptop="Física"] [data-tsw]');
    ok(await u.st(() => { const [a, b] = planWeeks(); return a.top.Física === "Óptica" && b.top.Física === "Ondas" && b.ok.Física && b.tag.Física === "cai muito"; }), "trocar com a próxima semana leva tudo junto"); await undo(); ok(await u.st(() => planWeek().top.Física === "Ondas"), "desfazer");
    await limpa(); await u.tap("#pwEdit"); await u.fill("#swSab", "Simulado novo"); await u.pick("#swTipo", "leve"); await u.fill("#swMar", "Um\n\nDois"); await u.tap(`[data-free="${await dia(4)}"]`); await u.ok();
    ok(await u.st(() => { const w = planWeek(); return w.sab === "Simulado novo" && w.tipo === "leve" && w.marcos.join() === "Um,Dois" && w.top.Química === "Gases" && w.tag.Física === "cai muito" && blocksOn(dayAdd(w.from, 4)).length === 0; }), "editar a semana e deixar a sexta livre");
    await u.tap("#pwNext"); ok(/S2 ·/.test(await view("#planWeek")), "próxima semana"); await u.tap("#pwNow"); await u.tap("#pwEdit"); await u.pick("#swWith", "s2"); await u.tap("#swGo"); ok(await u.st(() => planWeek().top.Física === "Óptica" && planWeek().from === weekKey(dkey())), "trocar o conteúdo de duas semanas"); await undo(); ok(await u.st(() => planWeek().sab === "Simulado novo"), "desfazer a troca");
  });
  await step("a prova muda de data e a semana vai junto", async () => {
    await limpa(); await u.go("provas"); ok(/24 e 25 de maio de 2030, 13:00 às 18:00/.test(await view('[data-exam="ex"]')) && /data estimada/.test(await view('[data-exam="ex"]')), "prova de dois dias, com horário e aviso de data estimada");
    await u.tap('[data-exam="ex"] .ttl .icon-btn'); const d = await dia(11); await u.fill("#eeDate", d); await u.fill("#eeUntil", await dia(10)); await u.ok(); ok(/último dia/.test(await aviso()), "recusa o fim antes do começo"); await u.fill("#eeUntil", ""); await u.tap("#eeEst"); await u.ok();
    ok(await u.st(d => S.exams[0].date === d && !S.exams[0].est && !S.exams[0].until, d) && /Levar a semana de prova junto/.test(await aviso()), "salva e pergunta se leva a semana"); await undo(); ok(await u.st(() => { const w = planWeeks(); return w[1].tipo === "prova" && w[1].guia && w[2].top.Física === "Óptica"; }), "a semana de prova acompanha");
    await limpa(); await u.fill("#exName", "Outra prova"); await u.fill("#exDate", await dia(25)); await u.tap("#exEst"); await u.tap("[data-form] [data-submit]"); ok(await u.st(() => S.exams.some(e => e.name === "Outra prova" && e.est === 1)), "adicionar com data estimada");
  });
  await step("livros", async () => {
    await limpa(); await u.go("plano"); ok(/atrasado/.test(await view('[data-plv="l2"]')) && /lendo agora/.test(await view('[data-plv="l1"]')), "avisa o atrasado e o da vez"); await u.tap('[data-plv="l2"] [data-lok]'); ok(await u.st(() => !!S.plan.find(x => x.id === "l2").done), "marcar como lido");
    await limpa(); await u.tap("#plBook"); await u.fill("#lvT", "Livro novo"); await u.ok(); const id = await u.st(() => S.plan.find(x => x.t === "Livro novo").id); await u.tap(`[data-plv="${id}"] [data-led]`); await u.tap(".ov [data-del]"); ok(await u.st(id => !S.plan.some(x => x.id === id), id), "criar e excluir"); await undo(); ok(await u.st(id => S.plan.some(x => x.id === id), id), "desfazer");
  });
  await step("nome de matéria e backup", async () => {
    ok(await u.st(() => { const f = planRename(new Map([["Física", "Fís."]])), w = planWeek(), a = w.top["Fís."] === "Ondas" && planCfg().core[0] === "Fís." && w.foco[0].s === "Fís."; f(); return a && planWeek().top.Física === "Ondas" && planCfg().core[0] === "Física"; }), "renomear uma matéria chega ao plano e volta");
    ok(await u.st(() => { const o = JSON.stringify(backupObj()), n = S.plan.length, d = JSON.stringify(planWeek().foco); S.plan = []; commit("plan"); importBackupText(o); return S.plan.length === n && JSON.stringify(planWeek().foco) === d && !!S.agenda.find(b => b.id === "fo2").role; }), "o backup guarda e devolve o plano");
  });
}

async function horarios({ browser, cloud, A, u, limpa, view, undo, foto }) {
  await step("navegar pelas semanas e pelos dias", async () => {
    await u.go("horarios"); await u.tap("#agNext"); await u.tap("#agNext"); ok(/S3 ·/.test(await view(".agnav")) && /Semana de prova/.test(await view(".agnav")) && /Só erros e fórmulas/.test(await view(".week")), "a semana de prova mostra a rotina dela"); await u.tap("#agNow"); await u.tap('[data-av="dia"]'); ok(await u.st(() => document.querySelector(".agd.on").dataset.agd === "2" && !!document.querySelector(".tli.now")), "visão do dia abre em hoje, com o bloco de agora");
    await u.tap('[data-agd="5"]'); ok(/Simulado 1/.test(await view("#agOne")) && /Noite livre/.test(await view("#agOne")), "sábado"); await u.tap("#agOne [data-add]"); await u.fill("#bTitle", "Bloco novo"); await u.fill("#bStart", "08:00"); await u.fill("#bEnd", "09:00"); await u.pick("#bRole", "erros"); await u.ok();
    ok(await u.st(() => { const b = S.agenda.find(x => x.title === "Bloco novo"); return b.day === 5 && b.sets.join() === "aula" && b.role === "erros"; }), "bloco novo entra na rotina desta semana"); await u.tap('[data-av="semana"]'); await u.tap('[data-blk="fo2"] b'); ok(await u.st(() => /Editar bloco/.test(document.querySelector(".ov h2").textContent) && document.querySelector('[data-set="prova"]').checked), "editar mostra o papel e as rotinas"); await u.tap(".ov [data-x]");
  });
  await step("rotina com IA troca só a desta semana e dá para voltar", async () => {
    const n = await u.st(() => S.agenda.length); await u.tap("#aiPlan"); await u.waitFor(() => !!document.querySelector("#plPref")); await u.ok(); await u.waitFor(() => /Adicionar 2 blocos/.test(document.querySelector(".ov [data-ok]")?.textContent || "")); await u.tap("#plRep"); await u.ok();
    ok(await u.st(() => { const on = b => !(b.sets || []).length || b.sets.includes("aula"); return S.agenda.filter(on).length === 2 && S.agenda.filter(b => b.sets?.join() === "prova").length === 13; }), "a semana de prova continua com a rotina dela"); await undo(); ok(await u.st(() => S.agenda.filter(b => b.sets?.join() === "aula,prova").length) === 13 && await u.st(() => S.agenda.length) === n + 2, "desfazer devolve os blocos antigos");
    await ev(A, () => { S.agenda = S.agenda.filter(b => b.role || b.id === "pr"); commit("agenda"); render(); });
  });
  await step("pendência agendada só aparece na data", async () => {
    await limpa(); await ev(A, () => { S.tasks = [{ id: "ta", text: "Fazer inscrição", note: "", subject: "", prio: "alta", start: dayAdd(dkey(), 5), due: dayAdd(dkey(), 9), status: "todo", done: false, work: 0, runStart: 0, createdAt: 1 }]; commit("tasks"); render(); }); await u.go("pendencias");
    ok(/0 a fazer/.test(await view(".head p")) && /1 agendada/.test(await view(".head p")) && await u.st(() => !buildMission().some(m => m.ref === "ta") && navCounts().hoje !== 1), "fica fora das contagens e da missão"); await u.tap("#schedBox summary"); ok(/aparece em/.test(await view("#schedBox")), "dá para ver o que vem");
    await ev(A, () => { S.tasks[0].start = dkey(); render(); }); ok(/1 a fazer/.test(await view(".head p")) && !await u.st(() => !!document.querySelector("#schedBox")), "chegou a data, entra na lista");
  });
  await step("mentor conhece o plano e preenche o foco com um toque", async () => {
    const base = cloud.ai, reply = { resposta: "Troque o foco de sexta.", acoes: [{ tipo: "semana", semana: "proxima", focos: [{ dia: 0, materia: "biologia", assunto: "Genética" }, { dia: 1, materia: "Física", assunto: "x" }, { dia: 2, materia: "", assunto: "" }] }], memoria: [] }; cloud.ai = (a, c) => /Você é o mentor de estudos do Memora/.test(a.prompt) ? { json: reply } : base(a, c);
    await u.go("mentor"); await u.tap("[data-ask]"); await u.waitFor(() => S.mentor.length === 2 && !MENT.ctl); const p = cloud.aiCalls.at(-1).prompt, f = JSON.parse(p.match(/DADOS DO APP \(.*?\): (\{.*\})$/m)[1]).planoDoAno;
    ok(f.nome === "Plano de exemplo" && /S1/.test(f.estaSemana.semana) && f.blocosDeFoco.length && /Nunca fixe/.test(f.regraDoFoco), "fase, semana, foco e regra vão no pedido"); ok(await u.st(() => !planWeeks()[1].foco), "nada muda sozinho"); await limpa(); await u.tap("[data-act]");
    ok(await u.st(() => JSON.stringify(planWeeks()[1].foco)) === '{"0":{"s":"Biologia","t":"Genética"},"2":{"s":"","t":""}}', "só entram os dias que têm bloco de foco"); await undo(); ok(await u.st(() => !planWeeks()[1].foco), "desfazer");
  });
  await step("Evolução usa a meta de cada dia", async () => { await limpa(); await u.go("estatisticas"); await sleep(400); const m = await u.st(() => document.querySelectorAll(".gmark").length); ok(m === 3 && /de 3/.test(await view("#view")), "tracejado só nos dias do plano: " + m); });
  await step("mexer em semanas diferentes ao mesmo tempo", async () => {
    await settle([A]); const B = await openDevice(browser, cloud, { device: "phone", name: "fone", init: relogio("2030-05-08T16:45:00") }); await cloudReady(B); ok(await ev(B, () => planWeeks().length === 4 && planWeek().top.Química === "Gases"), "o celular recebe o plano");
    cloud.setOffline(A.name, true); await ev(A, () => { planWeeks()[0].sab = "Do iPad"; commit("plan"); }); await ev(B, () => { planWeeks()[3].marcos = ["Do celular"]; S.plan.find(x => x.id === "l1").done = Date.now(); commit("plan"); }); await settle([B]); cloud.setOffline(A.name, false); await settle([A, B]); await sleep(300);
    const s = () => [planWeeks()[0].sab, planWeeks()[3].marcos.join(), !!S.plan.find(x => x.id === "l1").done].join(); ok(await ev(A, s) === "Do iPad,Do celular,true" && await ev(B, s) === "Do iPad,Do celular,true", "as duas mudanças ficam nos dois");
    for (const r of ["painel", "missao", "plano", "horarios", "provas", "pendencias"]) { await ev(B, r => go(r), r); await sleep(200); ok(await ev(B, () => document.documentElement.scrollWidth <= innerWidth), "celular cabe na largura: " + r); if (r === "plano" || r === "horarios") await B.page.screenshot({ path: path.join(SHOTS, `plano-celular-${r}.png`) }); }
    ok(await ev(B, () => agMode()) === "dia", "no celular, os Horários abrem no dia"); ok(!B.errors.filter(e => !/favicon|net::ERR/.test(e)).length, "sem erros no celular"); await B.context.close();
    await reload(A); await cloudReady(A); ok(await u.st(() => planWeeks().length === 4 && planWeeks()[0].sab === "Do iPad" && S.exams.length === 1), "continua tudo lá depois de recarregar"); await u.go("plano"); await sleep(300); ok(await u.st(() => document.documentElement.scrollWidth <= innerWidth), "iPad cabe na largura"); await foto("ipad");
  });
}
module.exports = { scenarioPlano, planoExemplo };
