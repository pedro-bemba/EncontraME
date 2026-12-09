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

// condições da pesquisa pública (a lista e a contagem usam as mesmas)
function filtros({ q, provincia, municipio }) {
  let sql = '';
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
  return { sql, valores };
}

module.exports = {
  ...base,
  async pesquisarPublicas(pesquisa, { limite = 12, inicio = 0 } = {}) {
    const { sql, valores } = filtros(pesquisa);
    const [linhas] = await db.query(
      `${publico}${sql} order by p.criado_em desc, p.id desc limit ? offset ?`,
      [...valores, Number(limite), Number(inicio)]
    );
    return linhas;
  },
  async contarPublicas(pesquisa) {
    const { sql, valores } = filtros(pesquisa);
    const [[{ total }]] = await db.query(
      `select count(*) as total from pessoas p
       where exists (select 1 from casos c where c.pessoa = p.id and c.estado = 'em andamento')${sql}`,
      valores
    );
    return Number(total);
  },
  // quem pode ver uma foto: pública enquanto o caso estiver aberto
  async acessoAFoto(foto) {
    const [[linha]] = await db.query(
      `select p.id, p.usuario,
              exists (select 1 from casos c where c.pessoa = p.id and c.estado = 'em andamento') as publica
       from pessoas p where p.foto = ? limit 1`,
      [foto]
    );
    return linha ? { ...linha, publica: Boolean(linha.publica) } : null;
  },

  // os casos que um cidadão reportou, com o estado atual (sem a observação interna da polícia)
  async doUsuario(usuario) {
    const [linhas] = await db.query(
      `select p.id, p.nome, p.sobrenome, p.foto,
              date_format(p.criado_em, '%d/%m/%Y') as registado_em,
              c.id as caso, c.estado, date_format(c.atualizado_em, '%d/%m/%Y') as atualizado_em,
              c.admin is not null as com_agente,
              pr.nome as provincia_nome, m.nome as municipio_nome
       from pessoas p
       join casos c on c.pessoa = p.id
       join provincias pr on pr.id = p.provincia
       left join municipios m on m.id = p.municipio
       where p.usuario = ?
       order by c.estado = 'em andamento' desc, p.criado_em desc`,
      [usuario]
    );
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
