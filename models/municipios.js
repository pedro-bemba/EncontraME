const db = require('../configs/database');
const base = require('./base')('municipios', ['nome', 'provincia']);

module.exports = {
  ...base,
  async listarPorProvincia(id) {
    const [linhas] = await db.query('select id, nome from municipios where provincia = ? order by nome', [id]);
    return linhas;
  },
};
