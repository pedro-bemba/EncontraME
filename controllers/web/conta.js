const Pessoas = require('../../models/pessoas');
const Usuarios = require('../../models/usuarios');
const usuarios = require('../../services/usuarios');
const casos = require('../../services/casos');
const seguranca = require('../../services/seguranca');

// como o cidadão vê o estado do caso (sem a linguagem interna da polícia)
const SITUACAO = {
  'em andamento': (c) => (c.com_agente ? ['Em investigação', 'A polícia está a acompanhar o caso.'] : ['Registado', 'O caso é público e aguarda um agente.']),
  resolvido: () => ['Pessoa encontrada', 'O caso está encerrado e deixou de ser público.'],
  cancelado: () => ['Cancelado', 'O caso foi cancelado e deixou de ser público.'],
  'falsamente reportado': () => ['Encerrado pela polícia', 'A polícia encerrou o caso. Contacte a esquadra se tiver dúvidas.'],
  arquivado: () => ['Arquivado', 'Sem novas pistas por agora. A polícia pode reabri-lo.'],
};

async function mostrar(req, res, { erro = null, status = 200, secao = null } = {}) {
  const id = req.session.conta.id;
  const [lista, dadosDaConta] = await Promise.all([Pessoas.doUsuario(id), Usuarios.procurarPorId(id)]);
  const aviso = req.session.aviso;
  delete req.session.aviso;
  res.status(status).render('public/conta', {
    titulo: 'Os meus casos · Encontra-me',
    casos: lista.map((c) => {
      const [rotulo, explicacao] = SITUACAO[c.estado](c);
      return { ...c, rotulo, explicacao };
    }),
    dadosDaConta, aviso, erro, secao,
  });
}

exports.ver = (req, res) => mostrar(req, res);

exports.encontrada = async (req, res, next) => {
  const pessoa = Number(req.params.id);
  if (!Number.isInteger(pessoa) || pessoa <= 0) return next();
  const caso = await casos.encerrarPelaFamilia(pessoa, req.session.conta.id);
  if (!caso) return next();
  await seguranca.registar(req, {
    tipo: 'caso_encerrado_familia', usuario: req.session.conta.id, alvo: `caso #${caso.id}`,
    detalhe: 'Quem reportou indicou que a pessoa foi encontrada.',
  });
  req.session.aviso = 'Obrigado por nos avisar. O caso foi encerrado e já não aparece no site.';
  res.redirect('/conta');
};

exports.email = async (req, res) => {
  try {
    const email = await usuarios.alterarEmail(req.session.conta.id, req.body.email);
    await seguranca.registar(req, { tipo: 'conta_alterada', usuario: req.session.conta.id, detalhe: email ? 'Email alterado.' : 'Email removido.' });
    req.session.aviso = email ? 'Email guardado. Pode usá-lo para recuperar a palavra-passe.' : 'Email removido.';
    return res.redirect('/conta#conta');
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    return mostrar(req, res, { erro: erro.message, status: 400, secao: 'email' });
  }
};

exports.senha = async (req, res) => {
  try {
    await usuarios.alterarSenha(req.session.conta.id, req.body, req.sessionID);
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    return mostrar(req, res, { erro: erro.message, status: 400, secao: 'senha' });
  }
  await seguranca.registar(req, { tipo: 'conta_alterada', usuario: req.session.conta.id, detalhe: 'Palavra-passe alterada.' });
  req.session.aviso = 'Palavra-passe alterada. As outras sessões abertas com esta conta terminaram.';
  res.redirect('/conta#conta');
};
