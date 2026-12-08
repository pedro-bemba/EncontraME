const db = require('../configs/database');
const colunas = ['nome', 'sobrenome', 'bi', 'nip', 'aniversario', 'telefone', 'email', 'foto', 'senha', 'provincia'];
// a senha nunca sai nas consultas normais
const visiveis = ['id', ...colunas.filter((c) => c !== 'senha'), 'criado_em', 'atualizado_em'];
const base = require('./base')('administradores', colunas, visiveis);

module.exports = {
  ...base,
  async perfil(id) {
    const [[linha]] = await db.query(
      `select a.id, a.nome, a.sobrenome, a.nip, a.bi, a.email, a.telefone,
              date_format(a.aniversario, '%d/%m/%Y') as nascimento,
              date_format(a.criado_em, '%d/%m/%Y') as desde,
              p.nome as provincia_nome
       from administradores a join provincias p on p.id = a.provincia
       where a.id = ?`,
      [id]
    );
    return linha || null;
  },
  async senhaDe(id) {
    const [[linha]] = await db.query('select senha from administradores where id = ?', [id]);
    return linha?.senha || null;
  },
  // casos que este agente atualizou por último, por estado
  async casosPorEstado(id) {
    const [linhas] = await db.query(
      'select estado, count(*) as total from casos where admin = ? group by estado',
      [id]
    );
    return Object.fromEntries(linhas.map((l) => [l.estado, Number(l.total)]));
  },
  async procurarParaLogin(email) {
    const [[linha]] = await db.query('select id, senha from administradores where email = ?', [email]);
    return linha || null;
  },
};
