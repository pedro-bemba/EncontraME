const seguranca = require('../services/seguranca');
const Administradores = require('../models/administradores');

function encerrar(req, res, motivo = 'sessao') {
  req.session.destroy(() => res.redirect(`/admin/entrar?motivo=${motivo}`));
}

// enquanto a palavra-passe for temporária, só o perfil (para a trocar) e sair estão disponíveis
const PERMITIDO_COM_SENHA_TEMPORARIA = new Set(['/perfil', '/perfil/senha']);

module.exports = async (req, res, next) => {
  const conta = req.session.conta;

  if (conta?.tipo === 'admin') {
    if (await seguranca.sessaoSuspeita(req)) return encerrar(req, res);
    // o estado é lido a cada pedido: um agente desativado perde o acesso de imediato
    const agente = await Administradores.estado(conta.id);
    if (!agente || !agente.ativo) return encerrar(req, res, 'desativada');
    res.locals.papel = agente.papel;
    res.locals.trocarSenha = Boolean(agente.trocar_senha);
    if (agente.trocar_senha && !PERMITIDO_COM_SENHA_TEMPORARIA.has(req.path)) return res.redirect('/admin/perfil');
    return next();
  }

  // um cidadão com sessão a tentar entrar na área da polícia fica registado
  if (conta?.tipo === 'usuario') {
    await seguranca.registar(req, {
      tipo: 'acesso_negado', gravidade: 'aviso', usuario: conta.id,
      detalhe: `${req.method} ${req.originalUrl}`.slice(0, 500),
    });
  }
  res.redirect('/admin/entrar');
};

module.exports.encerrar = encerrar;
