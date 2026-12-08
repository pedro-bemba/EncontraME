const db = require('../configs/database');
const base = require('./base')('casos', ['pessoa', 'admin', 'estado', 'observacao']);

module.exports = {
  ...base,
  // só para agentes autenticados: inclui BI e o contacto de quem registou
  async listarPorEstado(estado, { q = '', provincia = '', municipio = '' } = {}) {
    let sql = `
      select c.id, c.estado, c.observacao,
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
      where c.estado = ?`;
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
    const [linhas] = await db.query(`${sql} order by c.criado_em desc limit 100`, valores);
    return linhas;
  },

  async contarPorEstado() {
    const [linhas] = await db.query('select estado, count(*) as total from casos group by estado');
    return Object.fromEntries(linhas.map((l) => [l.estado, Number(l.total)]));
  },
};
