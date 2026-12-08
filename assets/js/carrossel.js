// Carrossel de avisos: avança sozinho, pausa com o rato/foco/toque e respeita "reduzir movimento".
(() => {
  const raiz = document.querySelector('[data-carrossel]');
  if (!raiz) return;

  const pista = raiz.querySelector('.carrossel-pista');
  const slides = [...pista.children];
  const pontos = raiz.querySelector('.carrossel-pontos');
  const botaoPausa = raiz.querySelector('[data-pausa]');
  const INTERVALO = 6000;
  const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let atual = 0;
  let temporizador = null;
  let pausadoPeloUtilizador = reduzirMovimento;
  let pausaTemporaria = false;

  const botoesPonto = slides.map((_, i) => {
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'carrossel-ponto';
    botao.setAttribute('aria-label', `Ir para o aviso ${i + 1}`);
    botao.addEventListener('click', () => { irPara(i); iniciar(); });
    pontos.append(botao);
    return botao;
  });

  function marcar(i) {
    atual = i;
    botoesPonto.forEach((botao, j) => {
      botao.classList.toggle('ativo', j === i);
      botao.setAttribute('aria-current', j === i ? 'true' : 'false');
    });
  }

  function irPara(i, suave = !reduzirMovimento) {
    const n = (i + slides.length) % slides.length;
    pista.scrollTo({ left: slides[n].offsetLeft, behavior: suave ? 'smooth' : 'auto' });
    marcar(n);
  }

  function parar() {
    clearInterval(temporizador);
    temporizador = null;
  }

  function iniciar() {
    parar();
    if (pausadoPeloUtilizador || pausaTemporaria) return;
    temporizador = setInterval(() => irPara(atual + 1), INTERVALO);
  }

  function atualizarBotaoPausa() {
    raiz.classList.toggle('pausado', pausadoPeloUtilizador);
    botaoPausa.setAttribute('aria-label', pausadoPeloUtilizador ? 'Retomar' : 'Pausar');
  }

  function pausarTemporariamente(sim) {
    pausaTemporaria = sim;
    sim ? parar() : iniciar();
  }

  raiz.querySelector('[data-anterior]').addEventListener('click', () => { irPara(atual - 1); iniciar(); });
  raiz.querySelector('[data-seguinte]').addEventListener('click', () => { irPara(atual + 1); iniciar(); });
  botaoPausa.addEventListener('click', () => {
    pausadoPeloUtilizador = !pausadoPeloUtilizador;
    atualizarBotaoPausa();
    iniciar();
  });

  raiz.addEventListener('mouseenter', () => pausarTemporariamente(true));
  raiz.addEventListener('mouseleave', () => pausarTemporariamente(false));
  raiz.addEventListener('focusin', () => pausarTemporariamente(true));
  raiz.addEventListener('focusout', (e) => { if (!raiz.contains(e.relatedTarget)) pausarTemporariamente(false); });
  pista.addEventListener('touchstart', () => pausarTemporariamente(true), { passive: true });
  pista.addEventListener('touchend', () => pausarTemporariamente(false));
  document.addEventListener('visibilitychange', () => pausarTemporariamente(document.hidden));

  raiz.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(atual - 1); }
    if (e.key === 'ArrowRight') { e.preventDefault(); irPara(atual + 1); }
  });

  // quando o utilizador arrasta, o ponto ativo acompanha o slide mais próximo
  let fimDoScroll;
  pista.addEventListener('scroll', () => {
    clearTimeout(fimDoScroll);
    fimDoScroll = setTimeout(() => {
      const i = Math.round(pista.scrollLeft / pista.clientWidth);
      if (i !== atual && slides[i]) marcar(i);
    }, 120);
  }, { passive: true });

  addEventListener('resize', () => irPara(atual, false));

  raiz.classList.add('carrossel--js');
  marcar(0);
  atualizarBotaoPausa();
  iniciar();
})();
