// node tests/revisao.test.mjs
import assert from "node:assert/strict";
import { agendar, DIA } from "../js/revisao.js";

const t = 1_000_000;
assert.deepEqual(agendar(undefined, "acertei", t), { caixa: 1, proxima: t + 1 * DIA }); // card novo
assert.deepEqual(agendar(1, "acertei", t), { caixa: 2, proxima: t + 2 * DIA });
assert.deepEqual(agendar(4, "acertei", t), { caixa: 5, proxima: t + 16 * DIA });
assert.deepEqual(agendar(5, "acertei", t), { caixa: 5, proxima: t + 16 * DIA }); // teto
assert.deepEqual(agendar(3, "errei", t), { caixa: 0, proxima: t });              // volta já
assert.deepEqual(agendar(0, "dificil", t), { caixa: 1, proxima: t + DIA });
assert.deepEqual(agendar(3, "dificil", t), { caixa: 3, proxima: t + DIA });     // mantém caixa
assert.deepEqual(agendar(99, "acertei", t), { caixa: 5, proxima: t + 16 * DIA }); // dado estranho
console.log("revisao: ok");
