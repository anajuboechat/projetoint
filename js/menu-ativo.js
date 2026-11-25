// marca na barra lateral o link da página atual
document.querySelectorAll(".sidebar a").forEach((a) => {
  const alvo = new URL(a.getAttribute("href"), location.href).pathname;
  const aqui = location.pathname.endsWith("/") ? location.pathname + "index.html" : location.pathname;
  if (alvo === aqui) {
    a.classList.add("ativo");
    a.setAttribute("aria-current", "page");
  }
});
