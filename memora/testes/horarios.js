// Quadradinho de "feito" nos blocos da aba Horários e nos blocos de hoje do Painel.
const path = require("path");
const H = require("./harness"); const { Cloud, openDevice, ev, cloudReady, settle, sleep, R, ok, section, step } = H;
const { U } = require("./walkthrough");
const SHOTS = path.join(__dirname, "shots");
const errorsOf = (dev, cloud) => [...dev.errors, ...cloud.events.filter(e => e.name === "error").map(e => e.msg)].filter(e => !/favicon|net::ERR/.test(e));

async function scenarioHorarios(browser) {
  const cloud = new Cloud();
  const A = await openDevice(browser, cloud, { device: "ipad", name: "ipad" }); A.touch = true; const u = U(A); R.dev = A;
  await cloudReady(A);
  const tw = await ev(A, () => todayWd()); const other = (tw + 2) % 7;
  const idOf = t => u.st(t => S.agenda.find(b => b.title === t).id, t);

  section("[ipad] marcar blocos como feitos");
  await step("cada bloco ganha o quadradinho", async () => {
    await u.go("horarios");
    await u.tap(`[data-add="${tw}"]`); await u.fill("#bTitle", "Química"); await u.fill("#bStart", "14:00"); await u.fill("#bEnd", "15:30"); await u.ok();
    await u.tap(`[data-add="${other}"]`); await u.fill("#bTitle", "Redação"); await u.fill("#bStart", "19:00"); await u.fill("#bEnd", "20:00"); await u.ok();
    ok(await u.st(() => S.agenda.length === 2 && document.querySelectorAll(".blk .bchk").length === 2), "os 2 blocos têm o quadradinho");
    ok(/0 de 2 feitos nesta semana/.test(await u.st(() => document.querySelector(".head p").textContent)), "o cabeçalho mostra 0 de 2 feitos nesta semana");
  });
  await step("marcar e desmarcar sem abrir o editor", async () => {
    const id = await idOf("Química");
    await u.tap(`[data-bdone="${id}"]`);
    const r = await u.st(id => ({ ov: !!document.querySelector(".ov"), done: blkDone(S.agenda.find(b => b.id === id), dkey()), cls: document.querySelector(`[data-blk="${id}"]`).classList.contains("done"), aria: document.querySelector(`[data-bdone="${id}"]`).getAttribute("aria-checked"), head: document.querySelector(".head p").textContent }), id);
    ok(!r.ov && r.done && r.cls && r.aria === "true", "tocar no quadradinho marca como feito, sem abrir o editor");
    ok(/1 de 2 feitos nesta semana/.test(r.head), "o cabeçalho passa para 1 de 2 feitos");
    await u.tap(`[data-bdone="${id}"]`);
    ok(await u.st(id => !blkDone(S.agenda.find(b => b.id === id), dkey()), id), "tocar de novo desmarca");
    await u.tap(`[data-blk="${id}"] b`);
    ok(await u.st(() => /Editar bloco/.test(document.querySelector(".ov h2")?.textContent || "")), "tocar no resto do bloco continua abrindo o editor");
    await u.tap(".ov [data-x]");
  });
  await step("o bloco de outro dia marca a data daquele dia nesta semana", async () => {
    const id = await idOf("Redação");
    await u.tap(`[data-bdone="${id}"]`);
    const r = await u.st(([id, d]) => ({ keys: Object.keys(S.agenda.find(b => b.id === id).done), want: weekDay(d) }), [id, other]);
    ok(r.keys.length === 1 && r.keys[0] === r.want, "marca em " + r.keys.join());
  });
  await step("o Painel mostra os blocos de hoje com o quadradinho", async () => {
    await u.go("painel");
    const id = await idOf("Química");
    ok(await u.st(id => !!document.querySelector(`.blkrow [data-bdone="${id}"]`), id), "o bloco de hoje no Painel tem o quadradinho");
    await u.tap(`.blkrow [data-bdone="${id}"]`);
    ok(await u.st(id => blkDone(S.agenda.find(b => b.id === id), dkey()) && document.querySelector(".blkrow").classList.contains("bdone"), id), "marcar pelo Painel");
    await u.go("horarios");
    ok(await u.st(id => document.querySelector(`[data-blk="${id}"]`).classList.contains("done"), id), "a marca feita no Painel aparece em Horários");
  });
  await step("a semana nova começa sem marcas e as marcas antigas não se acumulam", async () => {
    const id = await idOf("Química");
    await u.st(id => { const b = S.agenda.find(x => x.id === id); b.done = { [dkey(new Date(Date.now() - 7 * DAY))]: 1, [dkey(new Date(Date.now() - 100 * DAY))]: 1 }; commit("agenda"); render(); }, id);
    ok(await u.st(id => !document.querySelector(`[data-blk="${id}"]`).classList.contains("done"), id), "a marca da semana passada não vale para esta semana");
    await u.tap(`[data-bdone="${id}"]`);
    const keys = await u.st(id => Object.keys(S.agenda.find(x => x.id === id).done).sort(), id);
    ok(keys.length === 2 && keys.includes(await u.st(() => dkey())), "mantém a semana passada e apaga marcas com mais de 10 semanas: " + keys.join(", "));
  });

  section("[pc] outro aparelho e celular");
  const B = await openDevice(browser, cloud, { device: "desktop", name: "pc" });
  await cloudReady(B);
  await step("o computador vê o que foi marcado no iPad", async () => {
    await settle([A, B]);
    const r = await ev(B, () => { go("horarios"); return { n: S.agenda.filter(b => blkDone(b, weekDay(b.day))).length, head: document.querySelector(".head p").textContent }; });
    ok(r.n === 2 && /2 de 2 feitos nesta semana/.test(r.head), "2 de 2 feitos também no computador");
  });
  await step("tela do celular", async () => {
    await A.page.screenshot({ path: path.join(SHOTS, "horarios-ipad.png") });
    const C = await openDevice(browser, cloud, { device: "phone", name: "celular" }); C.touch = true; await cloudReady(C);
    await ev(C, () => go("horarios")); await sleep(200);
    const over = await ev(C, () => document.documentElement.scrollWidth - innerWidth);
    await C.page.screenshot({ path: path.join(SHOTS, "horarios-celular.png") });
    await ev(C, () => go("painel")); await sleep(150);
    await C.page.screenshot({ path: path.join(SHOTS, "horarios-celular-painel.png") });
    ok(over <= 0, "a página não rola para o lado no celular");
    ok(errorsOf(C, cloud).length === 0, "celular sem erros");
    await C.context.close();
  });
  ok(errorsOf(A, cloud).length === 0 && errorsOf(B, cloud).length === 0, "sem erros no console: " + JSON.stringify(errorsOf(A, cloud).concat(errorsOf(B, cloud)).slice(0, 3)));
  await A.context.close(); await B.context.close(); R.dev = null;
}
module.exports = { scenarioHorarios };
