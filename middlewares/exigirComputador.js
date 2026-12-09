// A área da polícia só pode ser usada num computador: telemóveis e tablets são recusados.
// O servidor reconhece-os pelo browser; o script assets/js/computador.js apanha os que se fazem
// passar por computador (iPad, "versão para computador" no telemóvel).
const seguranca = require('../services/seguranca');

const MOVEL = /Mobi|Android|iPhone|iPad|iPod|Tablet|Kindle|Silk|Opera Mini|IEMobile|Windows Phone|webOS|BlackBerry|PlayBook/i;

function dispositivoMovel(req) {
  // Chrome, Edge e Samsung Internet dizem-no diretamente
  if (req.get('sec-ch-ua-mobile') === '?1') return true;
  return MOVEL.test(req.get('user-agent') || '');
}

async function exigirComputador(req, res, next) {
  if (!dispositivoMovel(req)) return next();

  // tentativas de entrar ou sessões de agentes a partir do telemóvel ficam registadas
  const conta = req.session?.conta;
  if (req.method === 'POST' || conta?.tipo === 'admin') {
    await seguranca.registar(req, {
      tipo: 'acesso_movel', gravidade: 'aviso',
      admin: conta?.tipo === 'admin' ? conta.id : null,
      alvo: req.method === 'POST' ? String(req.body?.email || '').slice(0, 255) || null : null,
      detalhe: `${req.method} ${req.originalUrl} · ${req.get('user-agent') || 'sem browser'}`.slice(0, 500),
    });
  }
  return mostrarAviso(req, res, 403);
}

function mostrarAviso(req, res, status = 200) {
  res.set('Cache-Control', 'no-store');
  res.status(status).render('admin/computador', { titulo: 'Use um computador' });
}

module.exports = exigirComputador;
module.exports.mostrarAviso = mostrarAviso;
module.exports.dispositivoMovel = dispositivoMovel;
