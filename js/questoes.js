import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";
import { 
  getDatabase, 
  ref, 
  get, 
  set 
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-database.js";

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
const auth = getAuth(app);
const db = getDatabase(app);

let uid = null;

onAuthStateChanged(auth, (user) => {
  if (user) {
    uid = user.uid;
  } else {
    showToast("Você precisa estar logado!");
    setTimeout(() => {
      window.location.href = "./login.html";
    }, 1000);
  }
});


function showToast(message) {
  const overlay = document.getElementById("toastOverlay");
  const toastMessage = document.getElementById("toastMessage");

  toastMessage.textContent = message;

  overlay.classList.remove("hidden");
  setTimeout(() => overlay.classList.add("show"), 15);

  setTimeout(() => {
    overlay.classList.remove("show");
    setTimeout(() => overlay.classList.add("hidden"), 300);
  }, 2500);
}

const params = new URLSearchParams(window.location.search);
const topico = params.get("topico");
const area = params.get("area");

document.getElementById("tituloTopico").innerText = topico;
const nomesArea = { quimica: "Química", biologia: "Biologia", fisica: "Física" };
document.getElementById("rotuloArea").textContent = nomesArea[area] || "";
document.getElementById("voltarConteudo").href = `conteudo.html?topico=${encodeURIComponent(topico)}&area=${encodeURIComponent(area)}`;
document.title = `Questões · ${topico} · MedVest+`;

let questoes = [];
let index = 0;
let alternativaSelecionada = null;
let acertos = 0;
let erros = 0;


let respondidasLocal = {};

const letras = ["A", "B", "C", "D", "E"];

function getIndiceCorreto(correta) {
  if (typeof correta === "number") return correta;
  if (typeof correta === "string") return letras.indexOf(correta.toUpperCase());
  return -1;
}

function processarEnunciado(texto) {
  const regexImagem = /!\[\]\((https:\/\/enem\.dev\/[^\)]+)\)/g;

  return texto.replace(regexImagem, (match, url) => {
    return `
      <br>
      <img src="${url}" alt="Imagem da questão" style="max-width: 100%; margin: 12px 0;">
      <br>
    `;
  });
}

async function carregar() {
  const caminho = `questoes/${area}/${topico}`;

  const snapshot = await get(ref(db, caminho));

  if (!snapshot.exists()) {
    document.getElementById("textoQuestao").innerText = "Nenhuma questão encontrada.";
    return;
  }

  questoes = Object.values(snapshot.val());
  mostrarQuestao();
  atualizarProgresso();
}

function mostrarQuestao() {
  alternativaSelecionada = null;

  const q = questoes[index];
  const enunciadoHTML = processarEnunciado(q.enunciado);

  document.getElementById("textoQuestao").innerHTML = enunciadoHTML;

  const areaAlt = document.getElementById("alternativas");
  areaAlt.innerHTML = "";
  confirmada = false;

  q.alternativas.forEach((texto, i) => {
    const div = document.createElement("button");
    div.type = "button";
    div.className = "alternativa";

    // texto vem do banco de questões da equipe e pode ter marcação, como o enunciado
    div.innerHTML = `
      <span class="bolinha">${letras[i]}</span>
      <span class="textinho">${texto}</span>
    `;

    div.onclick = () => selecionarAlternativa(i, div);
    areaAlt.appendChild(div);
  });

  const res = document.getElementById("resultadoResposta");
  res.innerHTML = "";
  res.className = "resultado";
  document.getElementById("btnConfirmar").disabled = false;
  document.getElementById("btnAnterior").disabled = index === 0;
  document.getElementById("btnProxima").disabled = index === questoes.length - 1;
}

let confirmada = false;

function selecionarAlternativa(i, div) {
  if (confirmada) return;
  alternativaSelecionada = i;
  document.querySelectorAll(".alternativa").forEach(a =>
    a.classList.remove("selecionada")
  );
  div.classList.add("selecionada");
}

document.getElementById("btnProxima").onclick = () => {
  if (index < questoes.length - 1) {
    index++;
    mostrarQuestao();
    atualizarProgresso();
  }
};

document.getElementById("btnAnterior").onclick = () => {
  if (index > 0) {
    index--;
    mostrarQuestao();
    atualizarProgresso();
  }
};

document.getElementById("btnConfirmar").onclick = async () => {
  if (alternativaSelecionada === null) {
    showToast("Selecione uma alternativa!");
    return;
  }

  const idQuestao = index;
  const caminhoResposta = `usuarios/${uid}/respostas/${area}/${topico}/${idQuestao}`;

  const jaRespondida = await get(ref(db, caminhoResposta));

  const corretaIndice = getIndiceCorreto(questoes[index].correta);
  const corretaLetra = letras[corretaIndice];

  const acertou = alternativaSelecionada === corretaIndice;
  const div = document.getElementById("resultadoResposta");


  if (!respondidasLocal[idQuestao]) {
    if (acertou) acertos++;
    else erros++;

    respondidasLocal[idQuestao] = true;
  }

  // marca a certa em verde e, se errou, a escolhida em vermelho; trava as alternativas
  confirmada = true;
  const alts = document.querySelectorAll(".alternativa");
  alts.forEach(a => { a.disabled = true; });
  if (alts[corretaIndice]) alts[corretaIndice].classList.add("certa");
  if (!acertou && alts[alternativaSelecionada]) alts[alternativaSelecionada].classList.add("errada");
  document.getElementById("btnConfirmar").disabled = true;

  div.className = `resultado ${acertou ? "ok" : "erro"}`;
  div.innerHTML = acertou
    ? `<p><strong>Acertou!</strong> A resposta é a ${corretaLetra}.</p>`
    : `<p><strong>Não foi dessa vez.</strong> A resposta certa é a ${corretaLetra}.</p>`;

  atualizarProgresso();

  if (jaRespondida.exists()) {
    div.innerHTML += `<p class="ja-respondida">Você já tinha respondido esta questão antes, então ela não conta de novo no seu histórico.</p>`;
    return;
  }

  await set(ref(db, caminhoResposta), {
    acertou,
    alternativa: letras[alternativaSelecionada],
    correta: corretaLetra,
    timestamp: Date.now()
  });
};

function atualizarProgresso() {
  document.getElementById("progresso").innerText = `Questão ${index + 1} de ${questoes.length}`;
  document.getElementById("nAcertos").textContent = acertos;
  document.getElementById("nErros").textContent = erros;
  document.getElementById("barraQ").style.width = `${questoes.length ? ((index + 1) / questoes.length) * 100 : 0}%`;
}

carregar();
