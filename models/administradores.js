const db = require('../configs/database');
const colunas = ['nome', 'sobrenome', 'bi', 'nip', 'aniversario', 'telefone', 'email', 'foto', 'senha', 'provincia'];
// a senha nunca sai nas consultas normais
const visiveis = ['id', ...colunas.filter((c) => c !== 'senha'), 'criado_em', 'atualizado_em'];
const base = require('./base')('administradores', colunas, visiveis);

module.exports = {
  ...base,
  async procurarParaLogin(email) {
    const [[linha]] = await db.query('select id, senha from administradores where email = ?', [email]);
    return linha || null;
  },
};
