import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, get, set } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBN2_GgoK-nXfOxefYlCE9i7PupwrNQkrY",
  authDomain: "medvestplus.firebaseapp.com",
  databaseURL: "https://medvestplus-default-rtdb.firebaseio.com",
  projectId: "medvestplus",
  storageBucket: "medvestplus.appspot.com",
  messagingSenderId: "261146979409",
  appId: "1:261146979409:web:3388c61d54f7d7f7205c70"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth();


const params = new URLSearchParams(window.location.search);
const simuladoId = params.get("id") || "S1";

console.log("📌 Simulado selecionado:", simuladoId);

const questionEl = document.getElementById("question");
const optionsEl = document.getElementById("options");
const nextBtn = document.getElementById("nextBtn");
const prevBtn = document.getElementById("prevBtn");
const navContainer = document.getElementById("questionNav");
const finishBtn = document.getElementById("finishBtn");
const overlay = document.getElementById("overlay");
const overlayText = document.getElementById("overlayText");

let questions = [];
let index = 0;
let answers = [];

async function loadQuestions() {
  try {
    const snapshot = await get(ref(db, `Simulados/${simuladoId}`));

    if (!snapshot.exists()) {
      questionEl.textContent = "Nenhuma questão encontrada.";
      return;
    }

    const data = snapshot.val();

    let todasQuestoes = Object.keys(data)
      .map(key => {
        const q = data[key];
        return {
          id: key,
          enunciado: q.enunciado || "",
          alternativas: q.alternativas || {},
          correta: q.correta || "",
          numero: q.numero || 0
        };
      })
      .sort(() => Math.random() - 0.5);

    questions = todasQuestoes;

    answers = Array(questions.length).fill(null);
    createNavButtons();
    renderQuestion();

  } catch (err) {
    console.error("❌ Erro ao carregar questões:", err);
    questionEl.textContent = "Erro ao carregar questões.";
  }
}

function createNavButtons() {
  navContainer.innerHTML = "";
  questions.forEach((_, i) => {
    const btn = document.createElement("button");
    btn.textContent = i + 1;
    btn.addEventListener("click", () => goToQuestion(i));
    navContainer.appendChild(btn);
  });
}

function renderQuestion() {
  const q = questions[index];
  document.getElementById("questaoNumero").textContent = `Questão ${index + 1} de ${questions.length}`;
  questionEl.textContent = q.enunciado;

  const letras = Object.keys(q.alternativas);
  const mapABCD = ["A", "B", "C", "D", "E"];

  optionsEl.innerHTML = "";
  if (letras.length === 0) {
    optionsEl.innerHTML = "<p class='sem-alternativas'>Sem alternativas cadastradas</p>";
  } else {
    letras.forEach((letra, idx) => {
      const label = document.createElement("label");
      label.className = "alt";
      const input = document.createElement("input");
      input.type = "radio";
      input.name = "answer";
      input.value = mapABCD[idx];
      input.checked = answers[index] === mapABCD[idx];
      input.addEventListener("change", () => { saveAnswer(); atualizarNav(); });
      const marca = document.createElement("span");
      marca.className = "letra";
      marca.textContent = mapABCD[idx];
      const texto = document.createElement("span");
      texto.textContent = q.alternativas[letra];
      label.append(input, marca, texto);
      optionsEl.appendChild(label);
    });
  }

  atualizarNav();
  prevBtn.disabled = index === 0;
  nextBtn.textContent = index === questions.length - 1 ? "Enviar respostas" : "Próxima";
}

function atualizarNav() {
  document.querySelectorAll(".question-buttons button").forEach((b, i) => {
    b.classList.toggle("active", i === index);
    b.classList.toggle("answered", answers[i] !== null);
    b.setAttribute("aria-current", i === index ? "true" : "false");
  });
  const feitas = answers.filter(a => a !== null).length;
  document.getElementById("respondidas").textContent = `${feitas} de ${questions.length} respondidas`;
  document.getElementById("barraRespondidas").style.width = `${questions.length ? (feitas / questions.length) * 100 : 0}%`;
}

// pede confirmação antes de enviar com questões em branco
function confirmarEnvio() {
  const emBranco = answers.filter(a => a === null).length;
  if (emBranco === 0) return true;
  return window.confirm(`Você deixou ${emBranco} ${emBranco === 1 ? "questão" : "questões"} em branco. Enviar mesmo assim?`);
}

function saveAnswer() {
  const selected = document.querySelector('input[name="answer"]:checked');
  answers[index] = selected ? selected.value : null;
}

nextBtn.addEventListener("click", () => {
  saveAnswer();
  if (index < questions.length - 1) {
    index++;
    renderQuestion();
  } else if (confirmarEnvio()) {
    enviarRespostas();
  }
});

prevBtn.addEventListener("click", () => {
  saveAnswer();
  if (index > 0) {
    index--;
    renderQuestion();
  }
});

finishBtn.addEventListener("click", () => {
  saveAnswer();
  if (!confirmarEnvio()) return;
  enviarRespostas();
});

function goToQuestion(i) {
  saveAnswer();
  index = i;
  renderQuestion();
}

async function enviarRespostas() {
  overlay.classList.remove("hidden");
  overlayText.textContent = "Calculando desempenho...";

  setTimeout(async () => {
    let acertos = 0;

    questions.forEach((q, i) => {
      if (answers[i] && answers[i].toUpperCase() === q.correta.toUpperCase()) {
        acertos++;
      }
    });

    const erros = questions.length - acertos;

    overlayText.innerHTML = `
      ✅ Você acertou <strong>${acertos}</strong> de <strong>${questions.length}</strong> questões!
      <br>Salvando no seu histórico...
    `;

    let uid = sessionStorage.getItem("uid");
    if (!uid && auth.currentUser) uid = auth.currentUser.uid;

    if (uid) {
      const resultRef = ref(db, `usuarios/${uid}/resultados_simulados/${simuladoId}`);

      await set(resultRef, {
        data: new Date().toISOString(),
        totalQuestoes: questions.length,
        acertos,
        erros
      });
    }

    setTimeout(() => {
      window.location.href = "../index.html";
    }, 3500);

  }, 1500);
}

loadQuestions();
