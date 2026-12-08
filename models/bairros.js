const db = require('../configs/database');
const base = require('./base')('bairros', ['nome', 'municipio']);

module.exports = {
  ...base,
  async listarPorMunicipio(id) {
    const [linhas] = await db.query('select id, nome from bairros where municipio = ? order by nome', [id]);
    return linhas;
  },
};
