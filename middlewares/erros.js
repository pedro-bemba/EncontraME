// Páginas de erro: públicas, da área da polícia, ou JSON na API.
const { randomBytes } = require('crypto');
const { ErroDeValidacao } = require('../services/erros');

// título, mensagem por omissão e ícone
const TEXTOS = {
  400: ['Pedido inválido', 'Os dados enviados não são válidos. Volte atrás, corrija-os e tente outra vez.', 'aviso'],
  403: ['Acesso recusado', 'Não tem permissão para fazer isto.', 'bloqueio'],
  404: ['Página não encontrada', 'A página que procura não existe ou foi removida. Se seguiu uma ligação para um caso, ele pode já ter sido encerrado.', 'procura'],
  413: ['Pedido demasiado grande', 'O que enviou excede o tamanho permitido. Reduza o texto ou a foto e tente outra vez.', 'aviso'],
  429: ['Demasiados pedidos', 'Fez demasiados pedidos em pouco tempo. Aguarde alguns minutos e tente outra vez.', 'espera'],
  500: ['Algo correu mal', 'Ocorreu um erro inesperado do nosso lado e já ficou registado. Tente outra vez daqui a pouco.', 'aviso'],
};

function naoEncontrado(req, res, next) {
  const erro = new Error('Página não encontrada');
  erro.status = 404;
  next(erro);
}

// eslint-disable-next-line no-unused-vars
function tratar(erro, req, res, next) {
  if (res.headersSent) return next(erro);

  let status = Number(erro.status || erro.statusCode) || 500;
  if (status < 400 || status > 599) status = 500;
  const [titulo, padrao, estilo] = TEXTOS[status] || TEXTOS[status >= 500 ? 500 : 400];

  // o código permite encontrar o erro na consola sem mostrar detalhes a quem visita
  const referencia = status >= 500 ? randomBytes(4).toString('hex') : null;
  if (referencia) console.error(`[erro ${referencia}] ${req.method} ${req.originalUrl}`, erro);

  // só as mensagens escritas por nós são mostradas; as das bibliotecas podem revelar detalhes internos
  const publica = status < 500 && (erro.publica || erro instanceof ErroDeValidacao);
  const mensagem = publica ? erro.message : padrao;

  if (req.originalUrl.startsWith('/api') || req.accepts(['html', 'json']) === 'json') {
    return res.status(status).json({ erro: mensagem, ...(referencia && { referencia }) });
  }

  const admin = req.originalUrl.startsWith('/admin');
  const acoes = admin
    ? [{ href: '/admin', texto: 'Voltar à área da polícia' }]
    : [{ href: '/', texto: 'Página inicial' }, { href: '/#casos', texto: 'Ver desaparecidos' }];
  res.locals.csrfToken ??= () => '';
  res.locals.conta ??= req.session?.conta || null;
  res.set('Cache-Control', 'no-store');

  res.status(status).render(admin ? 'erros/admin' : 'erros/publico', {
    titulo: `${titulo} · Encontra-me`, tituloErro: titulo, mensagem, estilo, status, referencia, acoes,
  }, (falha, html) => {
    if (falha) {
      console.error('Falha ao mostrar a página de erro:', falha);
      return res.type('text').send(`${titulo}. ${mensagem}`);
    }
    return res.send(html);
  });
}

module.exports = { naoEncontrado, tratar };
