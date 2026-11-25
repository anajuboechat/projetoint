import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";
import { getDatabase, ref, onValue, remove, update } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-database.js";
import { agendar, DIAS_POR_CAIXA } from "./revisao.js?v=1";

const firebaseConfig = {
  apiKey: "AIzaSyBN2_GgoK-nXfOxefYlCE9i7PupwrNQkrY",
  authDomain: "medvestplus.firebaseapp.com",
  projectId: "medvestplus",
  storageBucket: "medvestplus.firebasestorage.app",
  messagingSenderId: "261146979409",
  appId: "1:261146979409:web:3388c61d54f7d7f7205c70",
  databaseURL: "https://medvestplus-default-rtdb.firebaseio.com"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

const params = new URLSearchParams(window.location.search);
const nome = params.get("nome");
const tipo = params.get("tipo");
const idMateria = params.get("id") || "";
const nomesTipo = { quimica: "Química", biologia: "Biologia", fisica: "Física" };


const $ = (id) => document.getElementById(id);
$("categoryTitle").textContent = nome || "Matéria";
$("disciplinaRotulo").textContent = nomesTipo[tipo] || "";
document.title = `${nome} · MedVest+`;
$("addFlashcardBtn").href = `novoflashcard.html?nome=${encodeURIComponent(nome)}&id=${encodeURIComponent(idMateria)}&tipo=${encodeURIComponent(tipo)}`;

let UID = null;
let todos = [];
let fila = [];
let carregado = false;
let feitos = 0;
let atual = null;
let virado = false;
let sessaoAtiva = false;
const contagem = { acertei: 0, dificil: 0, errei: 0 };

onAuthStateChanged(auth, (user) => {
  if (!user) return window.location.href = "./login.html";
  UID = user.uid;
  onValue(ref(db, `usuarios/${UID}/categoria/${tipo}/${nome}/flashcards`), (snap) => {
    const data = snap.val();
    todos = data && typeof data === "object"
      ? Object.entries(data).map(([id, item]) => ({ _id: id, caixa: 0, ...item }))
      : [];
    renderLista();
    renderResumo();
    // só começa sozinha na primeira carga; depois, cada nota gravada dispara onValue e não pode reiniciar
    if (!carregado) { carregado = true; iniciarSessao(false); }
  });
});

function vencidos() {
  const agora = Date.now();
  return todos.filter(c => !c.proxima || c.proxima <= agora);
}

function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function renderResumo() {
  const n = todos.length;
  const hoje = vencidos().length;
  $("resumoMateria").textContent = n === 0
    ? "Nenhum flashcard ainda."
    : `${n} ${n === 1 ? "flashcard" : "flashcards"} · ${hoje} para revisar hoje`;
}

function iniciarSessao(tudo) {
  fila = embaralhar(tudo ? todos : vencidos());
  feitos = 0;
  contagem.acertei = contagem.dificil = contagem.errei = 0;
  if (fila.length === 0) return mostrarFim(false);
  sessaoAtiva = true;
  $("fim").hidden = true;
  $("sessao").hidden = false;
  proximo();
}

function proximo() {
  if (fila.length === 0) return mostrarFim(true);
  atual = fila.shift();
  virado = false;
  $("cartaoLado").textContent = "Pergunta";
  $("cartaoFrente").textContent = atual.frente || "";
  $("cartaoVerso").textContent = atual.verso || "";
  $("cartaoVerso").hidden = true;
  $("cartao").classList.remove("virado");
  $("acaoVirar").hidden = false;
  $("acaoNotas").hidden = true;
  const caixa = Math.min((atual.caixa || 0) + 1, DIAS_POR_CAIXA.length - 1);
  $("dicaAcertei").textContent = textoDias(DIAS_POR_CAIXA[caixa]);
  const total = feitos + fila.length + 1; // cards errados voltam para a fila e entram na conta
  $("progressoTexto").textContent = `${feitos + 1} de ${total}`;
  $("progressoBarra").style.width = `${(feitos / total) * 100}%`;
  $("cartao").focus();
}

function textoDias(d) {
  return d <= 1 ? "amanhã" : `em ${d} dias`;
}

function virar() {
  if (!atual || virado) return;
  virado = true;
  $("cartaoLado").textContent = "Resposta";
  $("cartaoVerso").hidden = false;
  $("cartao").classList.add("virado");
  $("acaoVirar").hidden = true;
  $("acaoNotas").hidden = false;
}

async function avaliar(nota) {
  if (!atual || !virado) return;
  const card = atual;
  atual = null;
  contagem[nota]++;
  const { caixa, proxima } = agendar(card.caixa, nota);
  if (nota === "errei") fila.push(card); // aparece de novo no fim desta sessão
  else feitos++;
  card.caixa = caixa;
  card.proxima = proxima;
  proximo();
  try {
    await update(ref(db, `usuarios/${UID}/categoria/${tipo}/${nome}/flashcards/${card._id}`), { caixa, proxima });
  } catch (err) {
    console.error("Erro ao salvar a revisão:", err);
  }
}

function mostrarFim(terminouSessao) {
  sessaoAtiva = false;
  atual = null;
  $("sessao").hidden = true;
  $("fim").hidden = false;
  const temCards = todos.length > 0;
  $("btnRevisarTudo").hidden = !temCards;
  $("fimNumeros").hidden = !terminouSessao;
  if (terminouSessao) {
    $("fimTitulo").textContent = "Revisão concluída!";
    $("fimTexto").textContent = "Os cards que você acertou voltam nos próximos dias. Os difíceis voltam amanhã.";
    $("nAcertei").textContent = contagem.acertei;
    $("nDificil").textContent = contagem.dificil;
    $("nErrei").textContent = contagem.errei;
  } else if (temCards) {
    $("fimTitulo").textContent = "Tudo em dia por aqui";
    $("fimTexto").textContent = "Nenhum card vence hoje. Se quiser, dá para revisar todos mesmo assim.";
  } else {
    $("fimTitulo").textContent = "Comece criando flashcards";
    $("fimTexto").textContent = "Coloque uma pergunta na frente e a resposta no verso. Depois é só revisar aqui.";
  }
  renderResumo();
}

function renderLista() {
  const ul = $("listaCards");
  ul.innerHTML = "";
  $("todosTitulo").textContent = `Todos os flashcards (${todos.length})`;
  $("todos").hidden = todos.length === 0;
  todos.forEach(card => {
    const li = document.createElement("li");
    const textos = document.createElement("div");
    const f = document.createElement("strong");
    f.textContent = card.frente || "";
    const v = document.createElement("span");
    v.textContent = card.verso || "";
    textos.append(f, v);
    const quando = document.createElement("small");
    quando.textContent = !card.proxima ? "novo" : card.proxima <= Date.now() ? "para hoje" : `próxima: ${new Date(card.proxima).toLocaleDateString("pt-BR")}`;
    const del = document.createElement("button");
    del.type = "button";
    del.className = "excluir";
    del.textContent = "✕";
    del.setAttribute("aria-label", "Excluir este flashcard");
    del.addEventListener("click", () => {
      openConfirm("Excluir este flashcard?", async () => {
        await remove(ref(db, `usuarios/${UID}/categoria/${tipo}/${nome}/flashcards/${card._id}`));
        fila = fila.filter(c => c._id !== card._id);
        if (atual && atual._id === card._id) proximo();
      });
    });
    li.append(textos, quando, del);
    ul.appendChild(li);
  });
}

function openConfirm(message, onConfirm) {
  const backdrop = $("confirmBackdrop");
  $("confirmText").textContent = message;
  backdrop.classList.add("show");
  const cleanup = () => {
    backdrop.classList.remove("show");
    $("confirmYes").onclick = null;
    $("confirmNo").onclick = null;
  };
  $("confirmYes").onclick = async () => {
    try { await onConfirm(); } catch (err) { console.error(err); } finally { cleanup(); }
  };
  $("confirmNo").onclick = cleanup;
}

$("cartao").addEventListener("click", virar);
$("btnVirar").addEventListener("click", virar);
document.querySelectorAll(".nota").forEach(b => b.addEventListener("click", () => avaliar(b.dataset.nota)));
$("btnRevisarTudo").addEventListener("click", () => iniciarSessao(true));

document.addEventListener("keydown", (e) => {
  if ($("sessao").hidden || e.target.closest("input, textarea") || $("confirmBackdrop").classList.contains("show")) return;
  if (e.code === "Space" || e.key === "Enter") {
    if (!virado) { e.preventDefault(); virar(); }
  } else if (virado && ["1", "2", "3"].includes(e.key)) {
    avaliar({ "1": "errei", "2": "dificil", "3": "acertei" }[e.key]);
  }
});
