const Casos = require('../models/casos');
const { ErroDeValidacao } = require('./erros');

const estados = ['em andamento', 'resolvido', 'cancelado', 'falsamente reportado', 'arquivado'];

function validar(estado) {
  if (!estados.includes(estado)) throw new ErroDeValidacao('Estado inválido.');
}

async function listar(estado = 'em andamento') {
  validar(estado);
  return Casos.listarPorEstado(estado);
}

async function mudarEstado(id, estado, adminId, observacao) {
  validar(estado);
  return Casos.atualizar(id, { estado, admin: adminId, observacao });
}

module.exports = { estados, listar, mudarEstado };
