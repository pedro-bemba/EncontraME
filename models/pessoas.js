const db = require('../configs/database');
const base = require('./base')('pessoas', [
  'nome', 'sobrenome', 'bi', 'aniversario', 'foto', 'descricao',
  'usuario', 'relacao', 'provincia', 'municipio', 'bairro',
]);

// só casos em andamento são públicos; BI e contactos nunca são selecionados
const publico = `
  select p.id, p.nome, p.sobrenome, p.foto, p.descricao,
         date_format(p.aniversario, '%d/%m/%Y') as nascimento,
         timestampdiff(year, p.aniversario, curdate()) as idade,
         date_format(p.criado_em, '%d/%m/%Y') as registado_em,
         pr.nome as provincia_nome, m.nome as municipio_nome, b.nome as bairro_nome
  from pessoas p
  join provincias pr on pr.id = p.provincia
  left join municipios m on m.id = p.municipio
  left join bairros b on b.id = p.bairro
  where exists (select 1 from casos c where c.pessoa = p.id and c.estado = 'em andamento')`;

module.exports = {
  ...base,
  async pesquisarPublicas({ q, provincia, municipio }) {
    let sql = publico;
    const valores = [];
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
    const [linhas] = await db.query(`${sql} order by p.criado_em desc limit 24`, valores);
    return linhas;
  },
  // contacto de quem registou, apenas enquanto o caso está aberto
  async contacto(id) {
    const [[linha]] = await db.query(
      `select u.nome_completo as nome, u.telefone, p.relacao
       from pessoas p join usuarios u on u.id = p.usuario
       where p.id = ? and exists
         (select 1 from casos c where c.pessoa = p.id and c.estado = 'em andamento')`,
      [id]
    );
    return linha || null;
  },
  async procurarPublica(id) {
    const [[linha]] = await db.query(`${publico} and p.id = ?`, [id]);
    return linha || null;
  },
};
