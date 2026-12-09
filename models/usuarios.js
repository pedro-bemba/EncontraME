const db = require('../configs/database');
const colunas = ['nome_completo', 'telefone', 'email', 'senha', 'aniversario', 'provincia'];
// a senha nunca sai nas consultas normais
const visiveis = ['id', ...colunas.filter((c) => c !== 'senha'), 'criado_em', 'atualizado_em'];
const base = require('./base')('usuarios', colunas, visiveis);

module.exports = {
  ...base,
  async procurarPorEmail(email) {
    const [[linha]] = await db.query('select id, nome_completo, email from usuarios where lower(email) = ?', [email]);
    return linha || null;
  },
  async senhaDe(id) {
    const [[linha]] = await db.query('select senha from usuarios where id = ?', [id]);
    return linha?.senha || null;
  },
  async procurarParaLogin(telefone) {
    const [[linha]] = await db.query('select id, senha from usuarios where telefone = ?', [telefone]);
    return linha || null;
  },
};
