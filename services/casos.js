const Casos = require('../models/casos');
const { ErroDeValidacao, limitar } = require('./erros');
const { POR_PAGINA, paginar } = require('./paginacao');

const estados = ['em andamento', 'resolvido', 'cancelado', 'falsamente reportado', 'arquivado'];
const rotulos = {
  'em andamento': 'Em andamento', resolvido: 'Resolvidos', cancelado: 'Cancelados',
  'falsamente reportado': 'Falsamente reportados', arquivado: 'Arquivados',
};

function validar(estado) {
  if (!estados.includes(estado)) throw new ErroDeValidacao('Estado inválido.');
}

// casos de um estado, paginados; devolve { itens, paginacao }
async function listar(estado = 'em andamento', filtrosBrutos = {}, { pagina, porPagina = POR_PAGINA } = {}) {
  validar(estado);
  const filtros = {
    q: String(filtrosBrutos.q || '').trim().slice(0, 100),
    provincia: String(filtrosBrutos.provincia || ''),
    municipio: String(filtrosBrutos.municipio || ''),
  };
  const total = await Casos.contarFiltrados(estado, filtros);
  const paginacao = paginar({ total, pagina, porPagina, caminho: '/admin', query: { estado, ...filtros } });
  const itens = await Casos.listarPorEstado(estado, filtros, { limite: porPagina, inicio: paginacao.inicio });
  return { itens, paginacao };
}

// devolve sempre todos os estados, com zero nos que não têm casos
async function contar() {
  const totais = await Casos.contarPorEstado();
  return Object.fromEntries(estados.map((e) => [e, totais[e] || 0]));
}

// devolve o caso como estava antes, ou null se não existir
async function mudarEstado(id, estado, adminId, observacao) {
  validar(estado);
  limitar({ observacao }, { observacao: [2000, 'Observação'] });
  const antes = await Casos.procurarPorId(id);
  if (!antes) return null;
  await Casos.atualizar(id, { estado, admin: adminId, observacao: String(observacao || '').trim() || null });
  return antes;
}

// quem reportou indica que a pessoa foi encontrada: o caso fecha e deixa de ser público
// (a polícia pode reabri-lo). Devolve o caso, ou null se não for deste cidadão ou já estiver fechado.
async function encerrarPelaFamilia(pessoaId, usuarioId) {
  const caso = await Casos.abertoDoUsuario(pessoaId, usuarioId);
  if (!caso) return null;
  await Casos.atualizar(caso.id, {
    estado: 'resolvido',
    observacao: 'Indicado por quem reportou: a pessoa foi encontrada. A polícia pode reabrir o caso se for preciso.',
  });
  return caso;
}

module.exports = { estados, rotulos, validar, listar, contar, mudarEstado, encerrarPelaFamilia };
