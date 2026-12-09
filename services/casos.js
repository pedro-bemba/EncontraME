const Casos = require('../models/casos');
const { ErroDeValidacao, limitar } = require('./erros');

const estados = ['em andamento', 'resolvido', 'cancelado', 'falsamente reportado', 'arquivado'];
const rotulos = {
  'em andamento': 'Em andamento', resolvido: 'Resolvidos', cancelado: 'Cancelados',
  'falsamente reportado': 'Falsamente reportados', arquivado: 'Arquivados',
};

function validar(estado) {
  if (!estados.includes(estado)) throw new ErroDeValidacao('Estado inválido.');
}

async function listar(estado = 'em andamento', filtros = {}) {
  validar(estado);
  return Casos.listarPorEstado(estado, {
    q: String(filtros.q || '').trim(),
    provincia: String(filtros.provincia || ''),
    municipio: String(filtros.municipio || ''),
  });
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

module.exports = { estados, rotulos, validar, listar, contar, mudarEstado };
