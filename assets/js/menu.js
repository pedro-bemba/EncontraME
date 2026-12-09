// Menu da barra de navegação em ecrãs pequenos.
// Sem JavaScript as ligações ficam sempre visíveis; com ele, ficam atrás do botão ☰.
const nav = document.querySelector('[data-menu]');
const botao = nav?.querySelector('.nav-menu');

if (nav && botao) {
  nav.classList.add('nav--js');
  botao.hidden = false;

  const abrir = (aberto) => {
    nav.classList.toggle('nav--aberto', aberto);
    botao.setAttribute('aria-expanded', String(aberto));
    botao.setAttribute('aria-label', aberto ? 'Fechar menu' : 'Abrir menu');
  };

  botao.addEventListener('click', () => abrir(botao.getAttribute('aria-expanded') !== 'true'));

  // fecha ao escolher uma ligação (muitas são da própria página), com Esc e ao clicar fora
  nav.querySelector('.nav-links').addEventListener('click', (e) => {
    if (e.target.closest('a')) abrir(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('nav--aberto')) {
      abrir(false);
      botao.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (!nav.contains(e.target)) abrir(false);
  });
  // ao passar para ecrã grande o menu deixa de fazer sentido
  matchMedia('(min-width: 641px)').addEventListener('change', (e) => {
    if (e.matches) abrir(false);
  });
}
