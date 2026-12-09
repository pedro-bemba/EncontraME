const administradores = require('../../services/administradores');
const seguranca = require('../../services/seguranca');
const localizacoes = require('../../services/localizacoes');
const Administradores = require('../../models/administradores');
const { POR_PAGINA, paginar } = require('../../services/paginacao');

const nomeDe = (a) => `${a.nome} ${a.sobrenome} (NIP ${a.nip})`;
// volta à mesma página da lista depois de uma ação
const voltar = (valor) => (/^\/admin\/agentes(\?[^\s#]*)?$/.test(String(valor || '')) ? valor : '/admin/agentes');

exports.listar = async (req, res) => {
  const q = String(req.query.q || '').trim().slice(0, 100);
  const total = await Administradores.contar(q);
  const paginacao = paginar({ total, pagina: req.query.pagina, porPagina: POR_PAGINA, caminho: '/admin/agentes', query: { q } });
  const agentes = await Administradores.listarAgentes({ q, limite: POR_PAGINA, inicio: paginacao.inicio });
  res.render('admin/agentes', {
    titulo: 'Agentes', pagina: 'agentes', agentes, paginacao, q, eu: req.session.conta.id, voltar: req.originalUrl,
  });
};

async function mostrarFormulario(res, { erro = null, dados = {}, status = 200 } = {}) {
  res.status(status).render('admin/agenteNovo', {
    titulo: 'Novo agente', pagina: 'agentes', erro, dados, provincias: await localizacoes.provincias(),
  });
}

exports.formulario = (req, res) => mostrarFormulario(res);

exports.criar = async (req, res) => {
  const { nome, sobrenome, bi, nip, aniversario, telefone, email, provincia, papel } = req.body;
  let criado;
  try {
    criado = await administradores.criarAgente({ nome, sobrenome, bi, nip, aniversario, telefone, email, provincia, papel });
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    return mostrarFormulario(res, { erro: erro.message, dados: req.body, status: 400 });
  }
  await seguranca.registar(req, {
    tipo: 'agente_criado', admin: req.session.conta.id, alvo: criado.agente.email,
    detalhe: `${nomeDe(criado.agente)} · papel: ${criado.agente.papel}`,
  });
  // a palavra-passe temporária só aparece esta vez: não fica guardada em lado nenhum
  res.render('admin/senhaTemporaria', {
    titulo: 'Palavra-passe temporária', pagina: 'agentes', motivo: 'criado', novoAgente: criado.agente, senha: criado.senha,
  });
};

exports.mudarEstado = async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return next();
  const ativo = req.body.acao === 'ativar';
  if (id === req.session.conta.id) {
    req.session.aviso = 'Não pode desativar a sua própria conta.';
    return res.redirect(voltar(req.body.voltar));
  }
  let agente;
  try {
    agente = await administradores.definirAtivo(id, ativo);
  } catch (erro) {
    if (erro.status !== 400) throw erro;
    req.session.aviso = erro.message;
    return res.redirect(voltar(req.body.voltar));
  }
  if (!agente) return next();
  const dados = await Administradores.procurarPorId(id);
  await seguranca.registar(req, {
    tipo: ativo ? 'agente_ativado' : 'agente_desativado', gravidade: ativo ? 'info' : 'aviso',
    admin: req.session.conta.id, alvo: dados.email, detalhe: nomeDe(dados),
  });
  req.session.aviso = ativo ? `${nomeDe(dados)} foi reativado.` : `${nomeDe(dados)} foi desativado e as sessões abertas terminaram.`;
  res.redirect(voltar(req.body.voltar));
};

exports.redefinirSenha = async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) return next();
  if (id === req.session.conta.id) {
    req.session.aviso = 'Para mudar a sua palavra-passe use o seu perfil.';
    return res.redirect(voltar(req.body.voltar));
  }
  const dados = await Administradores.procurarPorId(id);
  if (!dados) return next();
  const senha = await administradores.redefinirSenha(id);
  await seguranca.registar(req, {
    tipo: 'senha_redefinida', gravidade: 'aviso', admin: req.session.conta.id, alvo: dados.email, detalhe: nomeDe(dados),
  });
  res.render('admin/senhaTemporaria', {
    titulo: 'Palavra-passe temporária', pagina: 'agentes', motivo: 'redefinida', novoAgente: dados, senha,
  });
};
