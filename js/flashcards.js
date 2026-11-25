import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { getAuth, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";
import { getDatabase, ref, onValue, remove } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-database.js";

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

const tipos = ["quimica", "biologia", "fisica"];
const nomes = { quimica: "Química", biologia: "Biologia", fisica: "Física" };
const imagens = {
  quimica: "../assets/images/quimica-removebg-preview.png",
  biologia: "../assets/images/biologia-removebg-preview.png",
  fisica: "../assets/images/fisica-removebg-preview.png"
};

const lista = document.getElementById("listaMaterias");
const busca = document.getElementById("buscaMaterias");
let UID = null;
let dadosAtuais = {};

onAuthStateChanged(auth, (user) => {
  if (!user) return window.location.href = "./login.html";
  UID = user.uid;
  onValue(ref(db, `usuarios/${UID}/categoria`), (snapshot) => {
    dadosAtuais = snapshot.val() || {};
    render();
  });
});

busca.addEventListener("input", render);

// cards sem "proxima" ainda não foram estudados, então contam como "para revisar"
function contar(materiaObj) {
  const cards = materiaObj && typeof materiaObj.flashcards === "object" && materiaObj.flashcards ? Object.values(materiaObj.flashcards) : [];
  const agora = Date.now();
  const hoje = cards.filter(c => !c.proxima || c.proxima <= agora).length;
  return { total: cards.length, hoje };
}

function render() {
  const termo = busca.value.trim().toLowerCase();
  lista.innerHTML = "";
  let algumaMateria = false;

  tipos.forEach(tipo => {
    const materias = Object.entries(dadosAtuais[tipo] || {})
      .filter(([nome]) => nome.toLowerCase().includes(termo));
    if (termo && materias.length === 0) return;

    const secao = document.createElement("section");
    secao.className = "disciplina";
    const cab = document.createElement("div");
    cab.className = "disciplina-cab";
    const img = document.createElement("img");
    img.src = imagens[tipo];
    img.alt = "";
    const h2 = document.createElement("h2");
    h2.textContent = nomes[tipo];
    cab.append(img, h2);
    secao.appendChild(cab);

    const grade = document.createElement("div");
    grade.className = "materias-grade";

    if (materias.length === 0) {
      const vazio = document.createElement("p");
      vazio.className = "vazio";
      vazio.textContent = `Nenhuma matéria de ${nomes[tipo]} ainda.`;
      grade.appendChild(vazio);
    }

    materias.forEach(([materiaNome, materiaObj]) => {
      algumaMateria = true;
      const idMateria = Object.keys(materiaObj || {}).find(k => k !== "flashcards") || "";
      const { total, hoje } = contar(materiaObj);

      const card = document.createElement("a");
      card.className = "materia-card";
      card.href = `categoria.html?nome=${encodeURIComponent(materiaNome)}&id=${encodeURIComponent(idMateria)}&tipo=${tipo}`;

      const titulo = document.createElement("strong");
      titulo.textContent = materiaNome;
      const info = document.createElement("span");
      info.textContent = total === 0 ? "Nenhum flashcard" : `${total} ${total === 1 ? "flashcard" : "flashcards"}`;
      card.append(titulo, info);

      if (hoje > 0) {
        const badge = document.createElement("span");
        badge.className = "badge-hoje";
        badge.textContent = `${hoje} para revisar`;
        card.appendChild(badge);
      }

      const del = document.createElement("button");
      del.type = "button";
      del.className = "excluir";
      del.setAttribute("aria-label", `Excluir a matéria ${materiaNome}`);
      del.textContent = "✕";
      del.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openConfirm(`Excluir a matéria "${materiaNome}" e todos os flashcards dela?`, async () => {
          await remove(ref(db, `usuarios/${UID}/categoria/${tipo}/${materiaNome}`));
        });
      });
      card.appendChild(del);
      grade.appendChild(card);
    });

    secao.appendChild(grade);
    lista.appendChild(secao);
  });

  if (termo && !lista.children.length) {
    lista.innerHTML = '<p class="vazio">Nenhuma matéria encontrada.</p>';
  }
  document.getElementById("dicaInicio").hidden = algumaMateria || !!termo;
}

function openConfirm(message, onConfirm) {
  const backdrop = document.getElementById("confirmBackdrop");
  document.getElementById("confirmText").textContent = message;
  backdrop.classList.add("show");
  const btnYes = document.getElementById("confirmYes");
  const btnNo = document.getElementById("confirmNo");
  const cleanup = () => {
    backdrop.classList.remove("show");
    btnYes.onclick = null;
    btnNo.onclick = null;
  };
  btnYes.onclick = async () => {
    try { await onConfirm(); } catch (err) { console.error("Erro ao excluir:", err); } finally { cleanup(); }
  };
  btnNo.onclick = cleanup;
}
