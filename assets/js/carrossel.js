// Carrosséis da página inicial (avisos e pessoas). Avançam sozinhos, uma página de cada vez,
// pausam com o rato/foco/toque e respeitam "reduzir movimento".
(() => {
  const reduzirMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('[data-carrossel]').forEach(iniciarCarrossel);

  function iniciarCarrossel(raiz) {
    const pista = raiz.querySelector('.carrossel-pista');
    const slides = [...pista.children];
    const pontos = raiz.querySelector('.carrossel-pontos');
    const botaoPausa = raiz.querySelector('[data-pausa]');
    const INTERVALO = Number(raiz.dataset.intervalo) || 6000;
    const rotulo = raiz.dataset.rotulo || 'página';
    if (!slides.length) return;

    let pagina = 0;
    let temporizador = null;
    let pausadoPeloUtilizador = reduzirMovimento;
    let pausaTemporaria = false;
    let botoesPonto = [];
    let destino = null; // posição para onde o próprio carrossel está a deslizar

    // distância entre o início de dois slides seguidos (largura + espaço)
    const passo = () => (slides[1] ? slides[1].offsetLeft - slides[0].offsetLeft : pista.clientWidth);
    const visiveis = () => Math.max(1, Math.round(pista.clientWidth / passo()));
    const totalPaginas = () => Math.ceil(slides.length / visiveis());
    // a última página encosta ao fim, para não deixar espaço vazio
    const primeiroDaPagina = (p) => Math.min(p * visiveis(), slides.length - visiveis());

    function criarPontos() {
      const total = totalPaginas();
      raiz.classList.toggle('carrossel--estatico', total <= 1);
      if (botoesPonto.length === total) return;
      pontos.replaceChildren();
      botoesPonto = Array.from({ length: total }, (_, i) => {
        const botao = document.createElement('button');
        botao.type = 'button';
        botao.className = 'carrossel-ponto';
        botao.setAttribute('aria-label', `Ir para ${rotulo} ${i + 1}`);
        botao.addEventListener('click', () => { irPara(i); iniciar(); });
        pontos.append(botao);
        return botao;
      });
    }

    function marcar(p) {
      pagina = p;
      botoesPonto.forEach((botao, j) => {
        botao.classList.toggle('ativo', j === p);
        botao.setAttribute('aria-current', j === p ? 'true' : 'false');
      });
    }

    function irPara(p, suave = !reduzirMovimento) {
      const total = totalPaginas();
      const n = ((p % total) + total) % total;
      const alvo = slides[primeiroDaPagina(n)];
      const esquerda = Math.min(alvo.offsetLeft - slides[0].offsetLeft, pista.scrollWidth - pista.clientWidth);
      destino = Math.abs(pista.scrollLeft - esquerda) > 2 ? esquerda : null;
      pista.scrollTo({ left: esquerda, behavior: suave ? 'smooth' : 'auto' });
      marcar(n);
    }

    function parar() {
      clearInterval(temporizador);
      temporizador = null;
    }

    function iniciar() {
      parar();
      if (pausadoPeloUtilizador || pausaTemporaria || totalPaginas() <= 1) return;
      temporizador = setInterval(() => irPara(pagina + 1), INTERVALO);
    }

    function pausarTemporariamente(sim) {
      pausaTemporaria = sim;
      sim ? parar() : iniciar();
    }

    function atualizarBotaoPausa() {
      raiz.classList.toggle('pausado', pausadoPeloUtilizador);
      botaoPausa.setAttribute('aria-label', pausadoPeloUtilizador ? 'Retomar' : 'Pausar');
    }

    raiz.querySelector('[data-anterior]').addEventListener('click', () => { irPara(pagina - 1); iniciar(); });
    raiz.querySelector('[data-seguinte]').addEventListener('click', () => { irPara(pagina + 1); iniciar(); });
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
      if (e.key === 'ArrowLeft') { e.preventDefault(); irPara(pagina - 1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); irPara(pagina + 1); }
    });

    // quando o utilizador arrasta, o ponto ativo acompanha a página mais próxima
    function sincronizar() {
      // durante um movimento feito pelo carrossel, só conta a posição final
      if (destino !== null) {
        const chegou = Math.abs(pista.scrollLeft - destino) <= 2;
        destino = null;
        if (chegou) return; // senão o utilizador interrompeu: segue a posição real
      }
      const noFim = pista.scrollLeft >= pista.scrollWidth - pista.clientWidth - 2;
      const p = noFim ? totalPaginas() - 1 : Math.round(pista.scrollLeft / passo() / visiveis());
      if (p !== pagina && botoesPonto[p]) marcar(p);
    }
    if ('onscrollend' in window) {
      pista.addEventListener('scrollend', sincronizar);
    } else {
      let fimDoScroll;
      pista.addEventListener('scroll', () => {
        clearTimeout(fimDoScroll);
        fimDoScroll = setTimeout(sincronizar, 150);
      }, { passive: true });
    }

    addEventListener('resize', () => {
      criarPontos();
      irPara(Math.min(pagina, totalPaginas() - 1), false);
      iniciar();
    });

    raiz.classList.add('carrossel--js');
    criarPontos();
    marcar(0);
    atualizarBotaoPausa();
    iniciar();
  }
})();
