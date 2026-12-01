// Texto das pendências nunca pode ser espremido pelas etiquetas e botões (ficava uma letra por linha).
const H = require("./harness"); const { Cloud, openDevice, ev, cloudReady, sleep, ok, section } = H;
async function scenarioPendencias(browser) {
  section("Pendências com texto legível em todos os aparelhos");
  const cloud = new Cloud();
  for (const device of ["desktop", "ipad", "ipadLand", "ipadSplit", "phone"]) {
    const A = await openDevice(browser, cloud, { device, name: device }); await cloudReady(A);
    await ev(A, () => {
      ["Física", "Matemática"].forEach(n => ensureSubject(n)); commit("settings");
      if (!S.tasks.length) { const d = n => dkey(new Date(Date.now() + n * 86400000));
        S.tasks.push({ id: "t1", text: "Terminar lista física", note: "", subject: "Física", prio: "alta", due: d(-4), status: "doing", done: false, work: 3000, runStart: 0, createdAt: Date.now() });
        S.tasks.push({ id: "t2", text: "Revisão da teoria de matrizes", note: "Ver videoaula", subject: "Matemática", prio: "alta", due: d(-3), status: "doing", done: false, work: 556, runStart: 0, createdAt: Date.now() });
        commit("tasks"); }
    });
    for (const r of ["painel", "pendencias"]) {
      await ev(A, r => go(r), r); await sleep(200);
      const w = await ev(A, () => Math.min(...[...document.querySelectorAll("[data-task] .grow")].map(g => g.getBoundingClientRect().width)));
      ok(w >= 150, `${device} · ${r}: texto com ${Math.round(w)} px de largura (mínimo 150)`);
    }
    await A.context.close();
  }
}
module.exports = { scenarioPendencias };
