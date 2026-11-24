// raiz do site: "../" quando a pagina esta em pages/, "./" no index
const BASE = window.location.pathname.includes("/pages/") ? "../" : "./";
let isLoggedIn = sessionStorage.getItem("isLoggedIn");

if (isLoggedIn === null) {
  sessionStorage.setItem("isLoggedIn", "false");
  isLoggedIn = false;
} else {
  isLoggedIn = (isLoggedIn === "true");
}


document.querySelectorAll(".cards a").forEach(link => {
  link.addEventListener("click", function (e) {
    e.preventDefault();

    const area = this.getAttribute("data-area");

    localStorage.setItem("areaSelecionada", area);

    window.location.href = `${BASE}pages/conteudos_${area}.html`;
  });
});

window.addEventListener("load", () => {
  const splash = document.querySelector(".splash");
  if (!splash) return;

  const visited = sessionStorage.getItem("visited");

  function redirectAccordingToLogin() {
    splash.classList.add("hidden");

    if (isLoggedIn) {
      if (!window.location.pathname.endsWith("index.html") && 
          !window.location.pathname.endsWith("/")) {
        window.location.href = `${BASE}index.html`;
      }
    } else {
      if (!window.location.pathname.endsWith("home.html") && 
          !window.location.pathname.endsWith("login.html") &&
          !window.location.pathname.endsWith("signin.html")) {
        window.location.href = `${BASE}pages/home.html`;
      }
    }
  }

  if (visited) {
    redirectAccordingToLogin();
  } else {
    setTimeout(() => {
      sessionStorage.setItem("visited", "true");
      redirectAccordingToLogin();
    }, 2500);
  }
});

document.querySelectorAll(".nav-link").forEach(link => {
  link.addEventListener("click", function (e) {
    e.preventDefault();
    const loading = document.getElementById("loading");

    loading.classList.remove("hidden");
    loading.classList.add("fade-in");

    setTimeout(() => {
      window.location.href = this.href;
    }, 1200);
  });
});
