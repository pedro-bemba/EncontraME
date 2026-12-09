// Proteção contra CSRF (um site malicioso a enviar formulários em nome de quem tem sessão aberta).
// 1) pedidos que alteram dados vindos de outra origem são recusados;
// 2) cada formulário leva um código secreto da sessão, que outro site não consegue ler.
const { randomBytes, timingSafeEqual } = require('crypto');

const SEGUROS = new Set(['GET', 'HEAD', 'OPTIONS']);
// rotas com envio de ficheiros: o código só é lido depois do upload (ver verificar)
const COM_FICHEIROS = new Set(['/reportar']);

function erro403() {
  const erro = new Error('O formulário expirou ou não veio deste site. Recarregue a página e tente outra vez.');
  erro.status = 403;
  erro.publica = true;
  return erro;
}

function codigoValido(req) {
  const esperado = req.session?.csrf;
  const recebido = req.body?._csrf ?? req.get('x-csrf-token');
  if (!esperado || typeof recebido !== 'string') return false;
  const a = Buffer.from(esperado);
  const b = Buffer.from(recebido);
  return a.length === b.length && timingSafeEqual(a, b);
}

function origemValida(req) {
  const origem = req.get('origin') || req.get('referer');
  if (!origem) return true; // alguns browsers não enviam; o código do formulário continua a ser exigido
  try {
    return new URL(origem).host === req.get('host');
  } catch {
    return false;
  }
}

function proteger(req, res, next) {
  // o código é criado só quando uma página com formulário o pede
  res.locals.csrfToken = () => {
    req.session.csrf ??= randomBytes(32).toString('hex');
    return req.session.csrf;
  };
  if (SEGUROS.has(req.method)) return next();
  if (!origemValida(req)) return next(erro403());
  if (req.is('multipart/form-data') && COM_FICHEIROS.has(req.path)) return next();
  return codigoValido(req) ? next() : next(erro403());
}

// para as rotas com ficheiros, depois de o multer ler o formulário
function verificar(req, res, next) {
  return codigoValido(req) ? next() : next(erro403());
}

module.exports = { proteger, verificar };
