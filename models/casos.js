const db = require('../configs/database');
const base = require('./base')('casos', ['pessoa', 'admin', 'estado', 'observacao']);

// condições do painel (a lista e a contagem usam as mesmas)
function condicoes(estado, { q = '', provincia = '', municipio = '' }) {
  let sql = 'where c.estado = ?';
  const valores = [estado];
  if (q) {
    sql += " and concat(p.nome, ' ', p.sobrenome) like ?";
    valores.push(`%${q}%`);
  }
  if (provincia) {
    sql += ' and p.provincia = ?';
    valores.push(provincia);
  }
  if (municipio) {
    sql += ' and p.municipio = ?';
    valores.push(municipio);
  }
  return { sql, valores };
}

module.exports = {
  ...base,
  // só para agentes autenticados: inclui BI e o contacto de quem registou
  async listarPorEstado(estado, filtros = {}, { limite = 20, inicio = 0 } = {}) {
    const { sql, valores } = condicoes(estado, filtros);
    const [linhas] = await db.query(
      `select c.id, c.estado, c.observacao,
              date_format(c.criado_em, '%d/%m/%Y %H:%i') as aberto_em,
              date_format(c.atualizado_em, '%d/%m/%Y %H:%i') as atualizado_em,
              timestampdiff(day, c.criado_em, now()) as dias,
              p.id as pessoa, p.nome, p.sobrenome, p.foto, p.bi, p.descricao, p.relacao,
              timestampdiff(year, p.aniversario, curdate()) as idade,
              pr.nome as provincia_nome, m.nome as municipio_nome, b.nome as bairro_nome,
              u.nome_completo as reportado_por, u.telefone as reportado_telefone,
              concat(a.nome, ' ', a.sobrenome) as agente, a.nip as agente_nip
       from casos c
       join pessoas p on p.id = c.pessoa
       join provincias pr on pr.id = p.provincia
       left join municipios m on m.id = p.municipio
       left join bairros b on b.id = p.bairro
       join usuarios u on u.id = p.usuario
       left join administradores a on a.id = c.admin
       ${sql}
       order by c.criado_em desc, c.id desc limit ? offset ?`,
      [...valores, Number(limite), Number(inicio)]
    );
    return linhas;
  },

  async contarFiltrados(estado, filtros = {}) {
    const { sql, valores } = condicoes(estado, filtros);
    const [[{ total }]] = await db.query(
      `select count(*) as total from casos c join pessoas p on p.id = c.pessoa ${sql}`, valores
    );
    return Number(total);
  },

  // o que as notificações precisam de saber sobre um caso (sem contactos públicos nem BI)
  async paraNotificar(id) {
    const [[linha]] = await db.query(
      `select c.id, c.estado, c.admin is not null as com_agente,
              p.id as pessoa, p.nome, p.sobrenome, p.provincia,
              pr.nome as provincia_nome, m.nome as municipio_nome,
              u.nome_completo as cidadao_nome, u.email as cidadao_email,
              a.nome as agente_nome, a.email as agente_email, a.ativo as agente_ativo
       from casos c
       join pessoas p on p.id = c.pessoa
       join provincias pr on pr.id = p.provincia
       left join municipios m on m.id = p.municipio
       join usuarios u on u.id = p.usuario
       left join administradores a on a.id = c.admin
       where c.id = ?`,
      [id]
    );
    return linha || null;
  },
  async daPessoa(pessoaId) {
    const [[linha]] = await db.query('select id from casos where pessoa = ? order by id desc limit 1', [pessoaId]);
    return linha?.id || null;
  },

  async abertoDoUsuario(pessoaId, usuarioId) {
    const [[linha]] = await db.query(
      `select c.id from casos c join pessoas p on p.id = c.pessoa
       where p.id = ? and p.usuario = ? and c.estado = 'em andamento'`,
      [pessoaId, usuarioId]
    );
    return linha || null;
  },

  async contarPorEstado() {
    const [linhas] = await db.query('select estado, count(*) as total from casos group by estado');
    return Object.fromEntries(linhas.map((l) => [l.estado, Number(l.total)]));
  },
};
