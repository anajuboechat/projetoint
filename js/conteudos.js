// Lista de conteúdos de uma matéria (usado por conteudos_quimica/biologia/fisica.html, que dizem a área em <body data-area>)
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, get } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBN2_GgoK-nXfOxefYlCE9i7PupwrNQkrY",
  authDomain: "medvestplus.firebaseapp.com",
  databaseURL: "https://medvestplus-default-rtdb.firebaseio.com",
  projectId: "medvestplus",
  storageBucket: "medvestplus.appspot.com",
  messagingSenderId: "261146979409",
  appId: "1:261146979409:web:3388c61d54f7d7f7205c70"
};

const db = getDatabase(initializeApp(firebaseConfig));
const area = document.body.dataset.area;
const container = document.getElementById("cards-container");
const resumo = document.getElementById("resumoArea");

async function carregarConteudos() {
  try {
    const snapshot = await get(ref(db, `questoes/${area}`));
    if (!snapshot.exists()) {
      container.innerHTML = "<p class='vazio'>Nenhum conteúdo encontrado.</p>";
      resumo.textContent = "";
      return;
    }
    const data = snapshot.val();
    const topicos = Object.keys(data);
    let totalQuestoes = 0;

    topicos.forEach(nome => {
      const n = data[nome] && typeof data[nome] === "object" ? Object.keys(data[nome]).length : 0;
      totalQuestoes += n;
      const card = document.createElement("a");
      card.className = "topico-card";
      card.href = `conteudo.html?topico=${encodeURIComponent(nome)}&area=${encodeURIComponent(area)}`;
      const titulo = document.createElement("strong");
      titulo.textContent = nome;
      const info = document.createElement("span");
      info.textContent = `${n} ${n === 1 ? "questão" : "questões"}`;
      const seta = document.createElement("span");
      seta.className = "seta";
      seta.setAttribute("aria-hidden", "true");
      seta.textContent = "→";
      card.append(titulo, info, seta);
      container.appendChild(card);
    });

    resumo.textContent = `${topicos.length} conteúdos · ${totalQuestoes} questões para praticar`;
  } catch (err) {
    console.error("Erro ao carregar conteúdos:", err);
    container.innerHTML = "<p class='vazio'>Erro ao carregar os conteúdos.</p>";
  }
}

carregarConteudos();
