// dados comuns a todas as páginas da área da polícia (barra lateral, perfil, alertas)
const casos = require('../services/casos');
const Administradores = require('../models/administradores');
const Registos = require('../models/registos');

module.exports = async (req, res, next) => {
  const [totais, agente, seguranca24h] = await Promise.all([
    casos.contar(),
    Administradores.procurarPorId(req.session.conta.id),
    Registos.resumo24h(),
  ]);

  const aviso = req.session.aviso;
  delete req.session.aviso;

  Object.assign(res.locals, {
    totais, agente, seguranca24h, aviso,
    estados: casos.estados,
    rotulos: casos.rotulos,
    pagina: 'casos',
    estado: null,
  });
  next();
};
