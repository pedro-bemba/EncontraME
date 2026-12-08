const db = require('../configs/database');
const colunas = ['nome_completo', 'telefone', 'email', 'senha', 'aniversario', 'provincia'];
// a senha nunca sai nas consultas normais
const visiveis = ['id', ...colunas.filter((c) => c !== 'senha'), 'criado_em', 'atualizado_em'];
const base = require('./base')('usuarios', colunas, visiveis);

module.exports = {
  ...base,
  async procurarParaLogin(telefone) {
    const [[linha]] = await db.query('select id, senha from usuarios where telefone = ?', [telefone]);
    return linha || null;
  },
};
