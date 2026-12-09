const db = require('../configs/database');
const colunas = ['nome', 'sobrenome', 'bi', 'nip', 'aniversario', 'telefone', 'email', 'foto', 'senha', 'provincia', 'papel', 'ativo', 'trocar_senha'];
// a senha nunca sai nas consultas normais
const visiveis = ['id', ...colunas.filter((c) => c !== 'senha'), 'criado_em', 'atualizado_em'];
const base = require('./base')('administradores', colunas, visiveis);

function pesquisaDeAgentes(q) {
  if (!q) return { sql: '', valores: [] };
  const termo = `%${q}%`;
  return { sql: "where concat(a.nome, ' ', a.sobrenome) like ? or a.nip like ? or a.email like ?", valores: [termo, termo, termo] };
}

module.exports = {
  ...base,
  async perfil(id) {
    const [[linha]] = await db.query(
      `select a.id, a.nome, a.sobrenome, a.nip, a.bi, a.email, a.telefone, a.papel, a.trocar_senha,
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
    const [[linha]] = await db.query('select id, senha, ativo from administradores where email = ?', [email]);
    return linha || null;
  },
  // o que cada pedido da área da polícia precisa de saber sobre a conta
  async estado(id) {
    const [[linha]] = await db.query('select id, papel, ativo, trocar_senha from administradores where id = ?', [id]);
    return linha || null;
  },
  // lista para a gestão de agentes, com a última entrada; q procura no nome, NIP ou email
  async listarAgentes({ q = '', limite = 5, inicio = 0 } = {}) {
    const { sql, valores } = pesquisaDeAgentes(q);
    const [linhas] = await db.query(
      `select a.id, a.nome, a.sobrenome, a.nip, a.email, a.telefone, a.papel, a.ativo, a.trocar_senha,
              p.nome as provincia_nome,
              date_format(a.criado_em, '%d/%m/%Y') as desde,
              (select date_format(max(r.criado_em), '%d/%m/%Y %H:%i') from registos r
                where r.admin = a.id and r.tipo = 'login') as ultima_entrada
       from administradores a join provincias p on p.id = a.provincia
       ${sql}
       order by a.ativo desc, a.nome, a.sobrenome limit ? offset ?`,
      [...valores, Number(limite), Number(inicio)]
    );
    return linhas;
  },
  // a quem avisar de um caso novo: os agentes ativos da província; sem nenhum, os gestores
  async aAvisarDeCasoNovo(provincia) {
    const [locais] = await db.query('select nome, email from administradores where ativo and provincia = ?', [provincia]);
    if (locais.length) return locais;
    const [gestores] = await db.query("select nome, email from administradores where ativo and papel = 'gestor'");
    return gestores;
  },
  async gestoresAtivos() {
    const [[{ total }]] = await db.query("select count(*) as total from administradores where papel = 'gestor' and ativo");
    return Number(total);
  },
  async contar(q = '') {
    const { sql, valores } = pesquisaDeAgentes(q);
    const [[{ total }]] = await db.query(`select count(*) as total from administradores a ${sql}`, valores);
    return Number(total);
  },
};
