# MedVest+

Plataforma de estudos para quem vai prestar vestibular de Medicina: simulados, banco de questões por matéria e flashcards, num só lugar. Projeto de conclusão (TCC) do curso Técnico em Informática para Internet do Ifes, feito em equipe de 4 pessoas.

![Telas do MedVest+](assets/images/celular.png)

## O que tem
- **Simulados** por vestibular (ENEM disponível; UNICAMP, FUVEST e UERJ marcados como "em breve") com tela de resultados.
- **Questões por matéria**: Química, Biologia e Física, com conteúdos de apoio.
- **Flashcards** organizados em categorias criadas pelo próprio aluno.
- **Conta de usuário**: cadastro e login com e-mail/senha ou Google, perfil, preferência de vestibular e notificações.

## Tecnologias
- HTML, CSS e JavaScript puro (sem framework)
- Firebase Authentication (e-mail/senha e Google)
- Firebase Realtime Database (usuários, flashcards, resultados e notificações)

## Como rodar
Por usar módulos JavaScript, o site precisa de um servidor local (abrir o `index.html` direto no navegador não funciona):

```bash
python -m http.server 8000
```

Depois abra `http://localhost:8000`.

## Testes
- `node tests/revisao.test.mjs`: agendamento da revisão dos flashcards.
- `tests/e2e/test_site.py`: passa por todas as páginas com Playwright (design, console e fluxos principais). O Firebase real é trocado por um falso em memória (`tests/e2e/fake-firebase.js`), então nada é gravado no projeto.

```bash
pip install playwright && python -m playwright install chromium
python -m http.server 8767
BASE=http://127.0.0.1:8767 python tests/e2e/test_site.py
```

## Estrutura
```
index.html      página inicial (com tela de abertura)
pages/          demais telas (home, login, cadastro, simulados, flashcards...)
js/             lógica de cada tela e integração com o Firebase
css/            estilos de cada tela
assets/images/  imagens e ícones
```

## Equipe
Ana Júlia Boechat, João Rodolfo Berger Andrade, Pedro Henrique Neumann Rezende e Wendell Lima Silva.
