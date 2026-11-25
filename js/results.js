import { initializeApp } from "https://www.gstatic.com/firebasejs/12.2.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/12.2.1/firebase-auth.js";
import { 
  getDatabase, 
  ref, 
  get 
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


const lista = document.getElementById("listaResultados");
const ctx = document.getElementById("graficoResultados");


function mostrarLoading(show) {
  document.getElementById("loading").classList.toggle("hidden", !show);
}


onAuthStateChanged(auth, async (user) => {
  if (!user) {
    window.location.href = "./login.html";
    return;
  }

  mostrarLoading(true);

  const uid = user.uid;

  const resultadosRef = ref(db, `usuarios/${uid}/resultados_simulados`);

  try {
    const snap = await get(resultadosRef);
    mostrarLoading(false);

    if (!snap.exists()) {
      lista.innerHTML = "<p>Você ainda não possui resultados registrados.</p>";
      return;
    }

    const dados = snap.val();

    lista.innerHTML = "";

    const labels = [];
    const values = [];

    // "S1" vira "1º Simulado ENEM"; a data vem em ISO do simulado-questoes.js
    const nomeDe = (id, r) => r.nomeSimulado || (/^S\d+$/.test(id) ? `${id.slice(1)}º Simulado ENEM` : id);
    const dataDe = (d) => {
      const t = Date.parse(d);
      return Number.isNaN(t) ? (d || "Sem data") : new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
    };

    Object.keys(dados).forEach((id) => {
      const r = dados[id];
      const nomeSimulado = nomeDe(id, r);
      const nota = r.nota || r.acertos || 0;
      const total = r.totalQuestoes || 0;

      const item = document.createElement("article");
      item.className = "item-resultado";
      const h3 = document.createElement("h3");
      h3.textContent = nomeSimulado;
      const quando = document.createElement("span");
      quando.className = "item-data";
      quando.textContent = dataDe(r.data);
      const nums = document.createElement("p");
      nums.className = "item-nota";
      nums.innerHTML = total ? `<b>${nota}</b> de ${total} acertos` : `<b>${nota}</b> acertos`;
      item.append(h3, quando, nums);
      if (total) {
        const barra = document.createElement("div");
        barra.className = "item-barra";
        barra.innerHTML = `<div style="width:${Math.round((nota / total) * 100)}%"></div>`;
        item.appendChild(barra);
      }
      lista.appendChild(item);

      labels.push(nomeSimulado);
      values.push(nota);
    });

    new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [{
          label: "Acertos por simulado",
          data: values,
          borderWidth: 3,
          tension: 0.3,
          borderColor: "#3d6a2f",
          backgroundColor: "#dcebc8",
          pointBackgroundColor: "#3d6a2f",
          pointRadius: 5
        }]
      },
      options: { responsive: true, maintainAspectRatio: false, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }, plugins: { legend: { display: false } } }
    });

  } catch (err) {
    console.error("Erro ao buscar resultados:", err);
    mostrarLoading(false);
    lista.innerHTML = "<p>Erro ao carregar resultados.</p>";
  }
});
