"""Testes de ponta a ponta do MedVest+ com Playwright (skill webapp-testing).

O Firebase de verdade é bloqueado: firebase-app/auth/database são trocados por tests/e2e/fake-firebase.js,
com um banco em memória. Nada é gravado no projeto real.

Rodar (da pasta do projeto), com o helper da skill subindo o servidor:
  python <skill>/scripts/with_server.py --server "python -m http.server 8770 --bind 127.0.0.1" --port 8770 -- python tests/e2e/test_site.py
Variáveis opcionais: BASE (padrão http://127.0.0.1:8770), SHOTS (pasta para salvar prints).
"""
import json
import os
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.environ.get("BASE", "http://127.0.0.1:8770")
SHOTS = os.environ.get("SHOTS")
FAKE = (Path(__file__).parent / "fake-firebase.js").read_text(encoding="utf-8")
CREME = "rgb(242, 240, 235)"

SEED = {
    "questoes": {
        "quimica": {"estequiometria": {"q1": {"enunciado": "Quantos mols há em 18 g de água?", "alternativas": ["0,5", "1", "2", "18", "36"], "correta": "B"}},
                    "eletroquimica": {"q1": {"enunciado": "O ânodo é o polo onde ocorre:", "alternativas": ["Redução", "Oxidação", "Neutralização", "Fusão", "Nada"], "correta": "B"}}},
        "biologia": {"citologia": {
            "q1": {"enunciado": "A organela da respiração celular é:", "alternativas": ["Ribossomo", "Golgi", "Mitocôndria", "Lisossomo", "Vacúolo"], "correta": "C"},
            "q2": {"enunciado": "A membrana plasmática é formada por:", "alternativas": ["DNA", "Lipídios e proteínas", "Celulose", "Amido", "Sais"], "correta": "B"}}},
        "fisica": {"cinematica": {"q1": {"enunciado": "Velocidade média é:", "alternativas": ["d/t", "t/d", "d·t", "m·a", "F/m"], "correta": "A"}}},
    },
    "conteudo": {"biologia": {"citologia": {"texto": "<h2>Citologia</h2><p>Citologia estuda as <strong>células</strong>.</p><ul><li>organelas</li><li>membranas</li></ul>"}}},
    "Simulados": {"S1": {
        "a": {"enunciado": "Os vírus são parasitas porque:", "alternativas": {"a": "Têm organelas", "b": "Só se replicam em células", "c": "São grandes", "d": "Fazem ATP", "e": "Fazem fotossíntese"}, "correta": "B", "numero": 1},
        "b": {"enunciado": "Em série, a corrente é:", "alternativas": {"a": "Diferente", "b": "Igual", "c": "Nula", "d": "Proporcional", "e": "Dobrada"}, "correta": "B", "numero": 2},
        "c": {"enunciado": "pH 7 é:", "alternativas": {"a": "Ácido", "b": "Básico", "c": "Neutro", "d": "Salino", "e": "Nenhum"}, "correta": "C", "numero": 3}}},
    "notificacoes": {"n1": {"mensagem": "Novo simulado disponível!", "data": "01/02/2025", "icon": 1},
                     "n2": {"mensagem": "Material novo liberado.", "data": "25/01/2025", "icon": 2}},
    "usuarios": {"uid_teste": {"username": "Aluno Teste", "email": "teste@medvest.local"}},
}
CONTAS = {"teste@medvest.local": {"uid": "uid_teste", "senha": "senha-de-teste"}}

falhas, oks = [], []


def check(cond, msg):
    (oks if cond else falhas).append(msg)
    print(("  ok   " if cond else "  FALHA ") + msg)


def main():
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        ctx = browser.new_context(viewport={"width": 1280, "height": 800})
        # nada sai para o Firebase real
        ctx.route("**/firebasejs/**", lambda r: r.fulfill(status=200, content_type="text/javascript", body=FAKE))
        ctx.route("**/*firebaseio.com/**", lambda r: r.abort())
        ctx.route("**/identitytoolkit.googleapis.com/**", lambda r: r.abort())
        ctx.add_init_script(f"""
            if (!localStorage.getItem('__fakeDB')) {{
              localStorage.setItem('__fakeDB', {json.dumps(json.dumps(SEED))});
              localStorage.setItem('__fakeContas', {json.dumps(json.dumps(CONTAS))});
            }}""")
        page = ctx.new_page()
        erros = []
        page.on("pageerror", lambda e: erros.append(f"pageerror: {e}"))
        page.on("console", lambda m: erros.append(f"console: {m.text}") if m.type == "error" else None)
        page.on("response", lambda r: erros.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(BASE) else None)
        page.on("dialog", lambda d: d.accept())

        def abrir(caminho, esperado_erro=False):
            erros.clear()
            page.goto(f"{BASE}/{caminho}")
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(400)
            return erros

        def sem_erros(nome, ignorar=()):
            ruins = [e for e in erros if not any(i in e for i in ignorar)]
            check(not ruins, f"{nome}: sem erros no console/rede" + (f" -> {ruins[:3]}" if ruins else ""))

        def design(nome, interna):
            info = page.evaluate("""() => {
                const sb = document.querySelector('.sidebar');
                const h1 = document.querySelector('h1');
                return {
                  bg: getComputedStyle(document.body).backgroundColor,
                  tema: [...document.styleSheets].some(s => (s.href || '').includes('tema.css')),
                  sbH: sb ? Math.round(sb.getBoundingClientRect().height) : null,
                  sbBg: sb ? getComputedStyle(sb).backgroundColor : null,
                  h1Font: h1 ? getComputedStyle(h1).fontFamily : '',
                };
            }""")
            alvo = page.evaluate("getComputedStyle(document.querySelector('.hero-band') || document.body).backgroundColor")
            check(alvo == CREME, f"{nome}: fundo creme ({alvo})")
            if interna:
                check(info["tema"], f"{nome}: carrega tema.css")
                if info["sbH"] is not None:
                    check(info["sbH"] == 64 and info["sbBg"] == CREME, f"{nome}: barra no topo de 64px ({info['sbH']}px)")
            if info["h1Font"]:
                check("Montserrat" in info["h1Font"], f"{nome}: título em Montserrat")
            if SHOTS:
                page.screenshot(path=os.path.join(SHOTS, nome.replace(" ", "_").replace("/", "-") + ".png"), full_page=True)

        # ---------- páginas públicas ----------
        print("\n# Públicas")
        abrir("pages/home.html"); sem_erros("home"); design("home", False)
        page.click("text=Mitocôndria"); page.click("#questao button[type=submit]")
        check("ok" in page.get_attribute("#q-resultado", "class"), "home: questão de exemplo marca acerto")

        abrir("pages/signin.html"); sem_erros("cadastro"); design("cadastro", False)
        page.fill("#username", "novo"); page.fill("#email", "novo@medvest.local")
        page.fill("#password", "123456"); page.fill("#confirm-password", "654321"); page.click("#submit")
        page.wait_for_timeout(300)
        check("não coincidem" in page.text_content("#confirm-error"), "cadastro: avisa senhas diferentes")

        abrir("pages/login.html"); sem_erros("login"); design("login", False)
        page.fill("#email", "teste@medvest.local"); page.fill("#password", "errada"); page.click("#submit")
        page.wait_for_timeout(500)
        check("incorretas" in page.text_content("#password-error"), "login: avisa credencial errada")
        page.fill("#password", "senha-de-teste"); page.click("#submit")
        page.wait_for_url("**/index.html", timeout=5000)
        check(page.evaluate("localStorage.getItem('isLoggedIn')") == "true", "login: entra e marca isLoggedIn")

        # ---------- telas internas ----------
        print("\n# Internas")
        abrir("index.html"); page.wait_for_timeout(600)
        check(page.url.endswith("/index.html"), "início: logado continua no painel (não vai para a home pública)")
        sem_erros("início"); design("início", True)
        check(page.get_attribute(".sidebar a[href='../index.html'], .sidebar a[href='./index.html'], .sidebar a.ativo", "class") is not None, "início: barra com link ativo")
        page.click(".cards a[data-area=quimica]"); page.wait_for_timeout(2500)
        check(page.url.endswith("/conteudos_quimica.html"), f"início: card Química abre a matéria ({page.url})")
        if not page.url.endswith("/conteudos_quimica.html"):
            abrir("pages/conteudos_quimica.html")
        page.wait_for_load_state("networkidle"); page.wait_for_timeout(300)
        check(page.locator(".topico-card").count() == 2, "química: lista os 2 conteúdos do banco")
        sem_erros("química"); design("química", True)
        for area in ("biologia", "fisica"):
            abrir(f"pages/conteudos_{area}.html"); sem_erros(area); design(area, True)
            check(page.locator(".topico-card").count() >= 1, f"{area}: lista conteúdos")

        abrir("pages/conteudo.html?topico=citologia&area=biologia"); sem_erros("conteúdo"); design("conteúdo", True)
        check("células" in page.text_content("#textoTopico"), "conteúdo: mostra o texto do banco")
        check(page.get_attribute("#voltarArea", "href") == "conteudos_biologia.html", "conteúdo: voltar leva para Biologia")
        page.click("#btnQuestoes"); page.wait_for_url("**/questoes.html**"); page.wait_for_load_state("networkidle"); page.wait_for_timeout(300)
        sem_erros("questões"); design("questões", True)
        page.locator(".alternativa").nth(0).click(); page.click("#btnConfirmar"); page.wait_for_timeout(400)
        check(page.locator(".alternativa.errada").count() == 1 and page.locator(".alternativa.certa").count() == 1, "questões: marca errada e certa")
        check(page.text_content("#nErros") == "1", "questões: placar conta o erro")
        check(page.is_disabled("#btnConfirmar"), "questões: trava depois de confirmar")
        resp = page.evaluate("JSON.parse(localStorage.__fakeDB).usuarios.uid_teste.respostas")
        check(bool(resp and resp["biologia"]["citologia"]), "questões: grava a resposta no banco")

        abrir("pages/simulados.html"); sem_erros("simulados"); design("simulados", True)
        check(page.locator(".card.em-breve").count() == 3, "simulados: 3 vestibulares em breve")
        topo = page.evaluate("document.querySelector('.botao-resultados').getBoundingClientRect().top")
        check(topo >= 64, f"simulados: botão Resultados abaixo da barra (top={topo:.0f}px)")
        abrir("pages/simulados-enem.html"); sem_erros("simulados ENEM"); design("simulados ENEM", True)
        abrir("pages/simulado-questoes.html?id=S1"); sem_erros("simulado"); design("simulado", True)
        page.locator(".alt").nth(1).click(); page.wait_for_timeout(200)
        check("1 de 3" in page.text_content("#respondidas"), "simulado: conta respondida ao marcar")
        page.click("#finishBtn"); page.wait_for_timeout(1500)
        res = page.evaluate("JSON.parse(localStorage.__fakeDB).usuarios.uid_teste.resultados_simulados")
        check(bool(res and res.get("S1")), "simulado: finaliza e grava o resultado")

        abrir("pages/resultados.html"); sem_erros("resultados"); design("resultados", True)
        check(page.locator("text=Você ainda não possui resultados").count() == 0, "resultados: mostra o simulado feito")
        txt = page.text_content("#listaResultados")
        check("1º Simulado ENEM" in txt and "T0" not in txt and "de 3 acertos" in txt, f"resultados: nome, data e nota legíveis ({txt.strip()[:60]})")

        abrir("pages/flashcards.html"); sem_erros("flashcards"); design("flashcards", True)
        check(page.is_visible("#dicaInicio"), "flashcards: dica quando não há matérias")
        abrir("pages/novacategoria.html"); sem_erros("nova matéria"); design("nova matéria", True)
        page.fill("#titulo", "teste e2e"); page.select_option("#tipo", "fisica"); page.click("#categoriaForm button")
        page.wait_for_url("**/flashcards.html"); page.wait_for_load_state("networkidle"); page.wait_for_timeout(300)
        check(page.locator(".materia-card").count() == 1, "flashcards: matéria criada aparece")
        page.click(".materia-card"); page.wait_for_url("**/categoria.html**"); page.wait_for_load_state("networkidle")
        sem_erros("revisão"); design("revisão", True)
        for frente, verso in (("F = m·a é a lei de?", "Newton"), ("Unidade de força", "Newton (N)")):
            page.click("#addFlashcardBtn"); page.wait_for_url("**/novoflashcard.html**"); page.wait_for_load_state("networkidle")
            page.fill("#front", frente); page.fill("#back", verso); page.click("button[type=submit]")
            page.wait_for_url("**/categoria.html**"); page.wait_for_load_state("networkidle"); page.wait_for_timeout(400)
        check("2 flashcards" in page.text_content("#resumoMateria"), "revisão: 2 cards criados")
        ids = page.evaluate("Object.keys(JSON.parse(localStorage.__fakeDB).usuarios.uid_teste.categoria.fisica['teste e2e'].flashcards)")
        check(len(set(ids)) == 2, "novo flashcard: ids diferentes")
        page.keyboard.press("Space"); page.keyboard.press("1"); page.wait_for_timeout(200)
        page.keyboard.press("Space"); page.keyboard.press("3"); page.wait_for_timeout(200)
        page.keyboard.press("Space"); page.keyboard.press("3"); page.wait_for_timeout(600)
        check(page.is_visible("#fim") and page.text_content("#nErrei") == "1" and page.text_content("#nAcertei") == "2", "revisão: termina com resumo 2 acertos / 1 erro")
        cards = page.evaluate("Object.values(JSON.parse(localStorage.__fakeDB).usuarios.uid_teste.categoria.fisica['teste e2e'].flashcards)")
        check(all(c.get("proxima") and c.get("caixa") == 1 for c in cards), "revisão: salva caixa e próxima revisão")
        abrir("pages/flashcards.html"); page.click(".materia-card .excluir"); page.click("#confirmYes"); page.wait_for_timeout(500)
        check(page.locator(".materia-card").count() == 0, "flashcards: exclui a matéria")

        abrir("pages/notificacoes.html"); sem_erros("notificações"); design("notificações", True)
        check(page.locator(".notification-card").count() == 2, "notificações: mostra as 2 do banco")
        page.locator(".delete-btn").first.click(); page.wait_for_timeout(300)
        check(page.locator(".notification-card").count() == 1, "notificações: fecha uma")

        abrir("pages/preferencia_usuario.html"); sem_erros("preferências"); design("preferências", True)
        page.locator(".card").nth(2).click(); page.click("#continuarBtn"); page.wait_for_url("**/index.html")
        pref = page.evaluate("JSON.parse(localStorage.__fakeDB).usuarios.uid_teste.preferencias.universidades")
        check(pref == ["ENEM"], "preferências: salva a escolha")

        abrir("pages/perfil.html"); sem_erros("perfil"); design("perfil", True)
        check(page.input_value("#name") == "Aluno Teste", "perfil: carrega o nome")

        # ---------- celular ----------
        print("\n# Celular (375px)")
        page.set_viewport_size({"width": 375, "height": 812})
        for cam in ("pages/home.html", "pages/login.html", "pages/signin.html", "index.html", "pages/simulados.html",
                    "pages/simulado-questoes.html?id=S1", "pages/flashcards.html", "pages/notificacoes.html",
                    "pages/perfil.html", "pages/conteudos_biologia.html", "pages/questoes.html?topico=citologia&area=biologia",
                    "pages/preferencia_usuario.html"):
            abrir(cam)
            larg = page.evaluate("[document.documentElement.scrollWidth, innerWidth]")
            check(larg[0] <= larg[1] + 1, f"celular {cam}: sem rolagem lateral ({larg[0]} vs {larg[1]})")

        browser.close()

    print(f"\n{len(oks)} ok, {len(falhas)} falhas")
    for f in falhas:
        print("  -", f)
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main()
