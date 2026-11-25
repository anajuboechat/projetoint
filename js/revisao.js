// Repetição espaçada (sistema Leitner): cada acerto sobe uma caixa e aumenta o intervalo.
export const DIAS_POR_CAIXA = [0, 1, 2, 4, 8, 16];
export const DIA = 24 * 60 * 60 * 1000;
const ULTIMA = DIAS_POR_CAIXA.length - 1;

// devolve a nova caixa e quando o card deve voltar
export function agendar(caixaAtual, nota, agora = Date.now()) {
  const caixa0 = Math.max(0, Math.min(caixaAtual || 0, ULTIMA));
  if (nota === "errei") return { caixa: 0, proxima: agora };
  if (nota === "dificil") return { caixa: Math.max(1, caixa0), proxima: agora + DIA };
  const caixa = Math.min(caixa0 + 1, ULTIMA);
  return { caixa, proxima: agora + DIAS_POR_CAIXA[caixa] * DIA };
}
