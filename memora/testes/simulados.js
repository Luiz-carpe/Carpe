// Aba Simulados por inteiro (simulados feitos no papel e corrigidos no app), com foco em anotações que não podem sumir.
const path = require("path");
const H = require("./harness"); const { Cloud, openDevice, reload, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");
const errorsOf = (dev, cloud) => [...dev.errors, ...cloud.events.filter(e => e.name === "error").map(e => e.msg)].filter(e => !/favicon|net::ERR/.test(e));

async function scenarioSimulados(browser) {
  const cloud = new Cloud();
  const A = await openDevice(browser, cloud, { device: "ipad", name: "ipad" }); A.touch = true; const u = U(A); R.dev = A;
  await cloudReady(A);
  const typeIn = async (dev, i, f, txt) => { const l = dev.app.locator(`[data-q="${i}"] [data-f="${f}"]`); await l.scrollIntoViewIfNeeded(); if (dev.touch) await l.tap(); else await l.click(); await l.pressSequentially(txt, { delay: 8 }); };
  const tapR = (dev, i, r) => U(dev).tap(`[data-q="${i}"] [data-r="${r}"]`);
  const Q = (dev, id) => ev(dev, id => SIMS[id].q.map(x => ({ r: x.r, c: x.c, n: x.n, s: x.s, g: !!x.g })), id);
  let fd, sid;

  section("[ipad] pasta FAMERP");
  await step("criar a pasta com disciplinas por faixa de questões", async () => {
    await u.go("simulados");
    await u.tap('[data-preset="outra"]');
    await u.fill("#fName", "FAMERP"); await u.fill("#fQn", "80"); await u.fill("#fH", "4"); await u.fill("#fM", "30");
    await u.fill("#fSubj", "Português\nInglês\nMatemática\nFísica\nQuímica\nBiologia\nHistória\nGeografia");
    await u.fill("#fRanges", "1-10 Português\n11-15 Inglês\n16-25 Matemática\n26-35 Física\n36-45 Química\n46-60 Biologia\n61-70 História\n71-80 Geografia");
    await u.ok();
    fd = await u.st(() => S.simfolders.find(f => f.name === "FAMERP")?.id);
    ok(fd && await u.st(id => fcDeck === null && simFolder === id, fd), "pasta FAMERP criada e aberta");
    await u.tap("#editF"); await u.fill("#fName", "FAMERP Medicina"); await u.ok();
    ok(await u.st(id => S.simfolders.find(f => f.id === id).name === "FAMERP Medicina", fd), "editar a pasta");
  });
  await step("novo simulado já vem com as disciplinas de cada questão", async () => {
    await u.tap("#newSim");
    ok(await u.st(() => document.querySelector("#smName").value === "1º Simulado FAMERP Medicina" && document.querySelector("#smQn").value === "80"), "nome e número de questões sugeridos pela pasta");
    await u.fill("#smH", "4"); await u.fill("#smM", "10"); await u.ok();
    sid = await u.st(() => simOpen);
    const q = await Q(A, sid);
    ok(q.length === 80 && q[0].s === "Português" && q[12].s === "Inglês" && q[50].s === "Biologia" && q[79].s === "Geografia", "80 questões com a disciplina certa em cada faixa");
    ok(await u.st(id => SIMS[id].dur === 250, sid), "tempo de prova 4h10");
  });

  section("[ipad] corrigir e anotar (o problema relatado)");
  await step("anotar conteúdo e comentário e marcar certo/errado em sequência", async () => {
    const plan = [[0, "c", "Interpretação de texto", ""], [1, "e", "Figuras de linguagem", "confundi metáfora com metonímia"], [2, "c", "Crase", ""], [3, "b", "Concordância", "não deu tempo"],
                  [4, "e", "Regência", "rever regência de assistir"], [5, "c", "Modernismo", ""], [6, "e", "Barroco", "estudar Gregório de Matos"], [7, "c", "Variação linguística", ""]];
    for (const [i, r, c, n] of plan) { await typeIn(A, i, "c", c); if (n) await typeIn(A, i, "n", n); await tapR(A, i, r); }
    await u.tap('[data-q="5"] [data-f="g"]');
    await sleep(700);
    const q = await Q(A, sid);
    const bad = plan.filter(([i, r, c, n]) => q[i].r !== r || q[i].c !== c || q[i].n !== n);
    ok(!bad.length, "as 8 questões guardaram certo/errado, conteúdo e comentário" + (bad.length ? " — perdidas: " + bad.map(b => b[0] + 1).join(",") : ""));
    ok(q[5].g, "chute marcado");
    const screen = await ev(A, () => [0, 1, 4, 6].map(i => document.querySelector(`[data-q="${i}"] [data-f="n"]`).value));
    ok(screen.join("|") === "|confundi metáfora com metonímia|rever regência de assistir|estudar Gregório de Matos", "os comentários continuam na tela depois de marcar as outras");
  });
  await step("anotações seguem intactas quando outro aparelho mexe no mesmo simulado", async () => {
    const B = await openDevice(browser, cloud, { device: "desktop", name: "pc" }); R.devB = B;
    await cloudReady(B);
    await typeIn(A, 10, "c", "Vocabulário");
    await ev(B, id => { SIMS[id].q[40].r = "c"; SIMS[id].q[40].c = "Estequiometria"; commitSim(SIMS[id]); }, sid);   // computador corrige outra questão
    await settle([B]); await sleep(600);
    await A.app.locator('[data-q="10"] [data-f="c"]').pressSequentially(" em inglês", { delay: 8 });
    await typeIn(A, 10, "n", "false friends");
    await tapR(A, 10, "e");
    await typeIn(A, 11, "c", "Interpretação em inglês"); await tapR(A, 12, "c");
    await sleep(800); await settle([A, B], 20000); await sleep(500);
    const qa = await Q(A, sid), qb = await Q(B, sid);
    ok(qa[10].c === "Vocabulário em inglês" && qa[10].n === "false friends" && qa[10].r === "e", "o que foi digitado enquanto chegava a mudança do computador ficou salvo");
    ok(qa[11].c === "Interpretação em inglês" && qa[12].r === "c", "as questões seguintes também");
    ok(qa[40].r === "c" && qa[40].c === "Estequiometria", "a correção feita no computador chegou ao iPad");
    ok(JSON.stringify(qa) === JSON.stringify(qb), "iPad e computador com o simulado idêntico");
    ok(qa[1].n === "confundi metáfora com metonímia" && qa[6].n === "estudar Gregório de Matos", "comentários antigos continuam lá");
  });
  await step("digitar e a mudança de outro aparelho chegar no mesmo meio segundo", async () => {
    const B = R.devB;
    await typeIn(A, 20, "c", "Funções");
    await ev(B, id => { SIMS[id].q[60].r = "e"; commitSim(SIMS[id]); }, sid);   // chega enquanto o texto ainda nem foi registrado
    await sleep(1500); await settle([A, B], 20000); await sleep(400);
    const qa = await Q(A, sid), qb = await Q(B, sid);
    ok(qa[20].c === "Funções" && qb[20].c === "Funções" && qa[60].r === "e", "texto recém-digitado e mudança do outro aparelho: os dois ficam");
  });
  await step("os dois aparelhos anotando a mesma questão: cada campo fica", async () => {
    const B = R.devB; const ub = U(B);
    await ev(B, ([f, id]) => { simFolder = f; simOpen = id; go("simulados"); }, [fd, sid]);
    await typeIn(B, 30, "n", "usar Torricelli");
    await typeIn(A, 30, "c", "Cinemática");
    await sleep(1500); await settle([A, B], 20000); await sleep(400);
    const qa = await Q(A, sid), qb = await Q(B, sid);
    ok(qa[30].c === "Cinemática" && qa[30].n === "usar Torricelli" && JSON.stringify(qa) === JSON.stringify(qb), "conteúdo do iPad e comentário do computador na mesma questão");
  });
  await step("sem internet: anota e sobe quando a conexão volta", async () => {
    cloud.setOffline("ipad", true);
    await typeIn(A, 35, "c", "Ligações químicas"); await typeIn(A, 35, "n", "sem internet"); await tapR(A, 35, "e");
    await sleep(800);
    cloud.setOffline("ipad", false); await ev(A, () => { Cloud.offline = false; Cloud.wait = 0; Cloud.flush(); });
    await settle([A, R.devB], 20000); await sleep(500);
    const qb = await Q(R.devB, sid);
    ok(qb[35].c === "Ligações químicas" && qb[35].n === "sem internet" && qb[35].r === "e", "o que foi feito sem internet chegou ao computador");
  });
  await step("fechar e abrir o app de novo mantém tudo", async () => {
    const before = await Q(A, sid);
    await reload(A); await cloudReady(A);
    ok(JSON.stringify(await Q(A, sid)) === JSON.stringify(before), "depois de reabrir, as 80 questões estão iguais");
    const nNotes = before.filter(x => x.n).length, nC = before.filter(x => x.c).length;
    ok(nNotes === 7 && nC >= 14, `${nC} conteúdos e ${nNotes} comentários guardados`);
  });

  section("[ipad] resto da aba");
  await step("filtros, por disciplina, gabarito e distribuir", async () => {
    await ev(A, ([f, id]) => { simFolder = f; simOpen = id; go("simulados"); }, [fd, sid]);
    await u.tap('#qf [data-f="erros"]');
    const n = await u.st(() => document.querySelectorAll("#qlist .qrow").length);
    const exp = await u.st(id => SIMS[id].q.filter(x => x.r === "e" || x.g || x.r === "b").length, sid);
    ok(n === exp, `filtro Erros e chutes: ${n} questões`);
    await u.tap('#qf [data-f="sem"]');
    ok(await u.st(id => document.querySelectorAll("#qlist .qrow").length === SIMS[id].q.filter(x => !x.r).length, sid), "filtro Sem correção");
    await u.tap('#qf [data-f="todas"]');
    ok(await u.st(() => /Português/.test([...document.querySelectorAll(".hbar .n")].map(x => x.textContent).join())), "quadro Por disciplina mostra Português");
    await u.pick('[data-q="70"] [data-f="s"]', "Biologia");
    ok(await u.st(id => SIMS[id].q[70].s === "Biologia", sid), "trocar a disciplina de uma questão");
    await u.tap("#qDist"); await u.fill("#dr", "71-75 Geografia"); await u.tap(".ov [data-ok]");
    ok(await u.st(id => SIMS[id].q[70].s === "Geografia", sid), "distribuir disciplinas por faixa");
    await u.tap("#qKey"); await u.fill("#kKey", "A".repeat(80)); await u.fill("#kMine", "A".repeat(70) + "B".repeat(5) + "-----"); await u.ok();
    const st = await u.st(id => simStats(SIMS[id]), sid);
    ok(st.a === 70 && st.e === 5 && st.b === 5, "corrigir pelo gabarito: 70 certas, 5 erradas, 5 em branco");
    ok(await u.st(id => SIMS[id].q[1].n === "confundi metáfora com metonímia" && SIMS[id].q[10].c === "Vocabulário em inglês", sid), "o gabarito não apaga conteúdos nem comentários");
  });
  await step("editar o simulado: mais e menos questões sem perder o que foi escrito", async () => {
    await u.tap("#editS"); await u.fill("#smQn", "85"); await u.ok();
    ok(await u.st(id => SIMS[id].q.length === 85 && SIMS[id].qn === 85, sid), "85 questões");
    await u.tap("#editS"); await u.fill("#smQn", "80"); await u.fill("#smName", "1º FAMERP (março)"); await u.ok();
    ok(await u.st(id => SIMS[id].q.length === 80 && SIMS[id].name === "1º FAMERP (março)" && SIMS[id].q[6].n === "estudar Gregório de Matos", sid), "de volta a 80, renomeado, comentários mantidos");
  });
  await step("simulado só com o total de acertos", async () => {
    await u.tap("#back"); await u.tap("#newSim"); await u.ok();
    const id2 = await u.st(() => simOpen);
    await u.fill("#simManual", "52"); await A.app.locator("#simManual").dispatchEvent("change");
    ok(await u.st(id => { const s = simStats(SIMS[id]); return s.manual && s.a === 52 && Math.round(s.pct * 100) === 65; }, id2), "52 de 80 = 65%");
    R.sim2 = id2;
  });
  await step("pasta: gráfico, média e lista", async () => {
    await u.tap("#back");
    ok(await u.st(() => document.querySelectorAll(".chart.perf .c").length === 2 && /2 simulados/.test(document.querySelector(".head p").textContent)), "gráfico com os 2 simulados");
    await u.tap("#back");
    const card = await u.st(id => document.querySelector(`[data-folder="${id}"]`).textContent, fd);
    ok(/Último/.test(card) && /Média/.test(card), "a pasta mostra último resultado e média");
  });
  await step("estatísticas e painel", async () => {
    await u.go("estatisticas"); await u.tap('#stTabs [data-t="simulados"]');
    ok(await u.st(() => document.querySelectorAll(".chart.perf .c[data-sim]").length >= 2), "estatísticas de simulados com o gráfico");
    await u.tap(`.chart.perf .c[data-sim="${sid}"]`);
    ok(await u.st(id => route === "simulados" && simOpen === id, sid), "tocar na barra abre o simulado");
    await u.go("painel");
    ok(await u.st(() => /%/.test(document.querySelector("[data-opensim]")?.textContent || "")), "painel mostra o último simulado");
  });
  await step("excluir e desfazer (simulado e pasta)", async () => {
    await ev(A, ([f, id]) => { simFolder = f; simOpen = id; go("simulados"); }, [fd, R.sim2]);
    await u.tap("#delS"); await u.ok();
    ok(await u.st(id => SIMS[id].deleted, R.sim2), "simulado excluído");
    await u.undo(); await u.waitFor(id => !SIMS[id].deleted, R.sim2); ok(true, "desfazer traz o simulado");
    await ev(A, f => { simOpen = null; simFolder = f; render(); }, fd);
    await u.tap("#editF"); await u.tap(".ov [data-del]"); await u.ok();
    ok(await u.st(f => !S.simfolders.some(x => x.id === f) && liveSims().every(s => s.folder !== f), fd), "pasta excluída com os simulados");
    await u.undo(); await u.waitFor(f => S.simfolders.some(x => x.id === f) && liveSims().filter(s => s.folder === f).length === 2, fd);
    ok(await u.st(id => SIMS[id].q[1].n === "confundi metáfora com metonímia", sid), "desfazer traz a pasta, os 2 simulados e os comentários");
  });
  await step("celular: dá para anotar e a tela não escapa para o lado", async () => {
    const C = await openDevice(browser, cloud, { device: "phone", name: "celular" }); C.touch = true;
    await cloudReady(C);
    await ev(C, ([f, id]) => { simFolder = f; simOpen = id; go("simulados"); }, [fd, sid]);
    await sleep(900);   // espera a primeira sincronização redesenhar a tela
    await typeIn(C, 50, "c", "Genética mendeliana"); await tapR(C, 50, "e");
    await sleep(800);
    const q50 = await ev(C, id => ({ c: SIMS[id].q[50].c, r: SIMS[id].q[50].r, val: document.querySelector('[data-q="50"] [data-f="c"]')?.value }), sid);
    ok(q50.c === "Genética mendeliana" && q50.r === "e", "anotar e corrigir pelo celular (a marcação mais recente vence) " + JSON.stringify(q50));
    await settle([A, R.devB, C], 20000); await sleep(500);
    const all = [await Q(A, sid), await Q(R.devB, sid), await Q(C, sid)].map(q => JSON.stringify(q));
    ok(all[0] === all[1] && all[1] === all[2] && JSON.parse(all[0])[50].r === "e", "iPad, computador e celular terminam iguais, com a marcação do celular");
    ok(await ev(C, () => document.documentElement.scrollWidth - innerWidth) <= 0, "sem rolagem lateral");
    await C.page.screenshot({ path: path.join(SHOTS, "simulados-celular.png") });
    ok(errorsOf(C, cloud).length === 0, "celular sem erros"); await C.context.close();
  });
  ok(errorsOf(A, cloud).length === 0 && errorsOf(R.devB, cloud).length === 0, "sem erros no console: " + JSON.stringify(errorsOf(A, cloud).concat(errorsOf(R.devB, cloud)).slice(0, 3)));
  await A.page.screenshot({ path: path.join(SHOTS, "simulados-ipad.png") });
  await A.context.close(); await R.devB.context.close(); R.dev = null;
}
module.exports = { scenarioSimulados };
