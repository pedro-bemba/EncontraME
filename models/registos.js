const db = require('../configs/database');

// condições dos filtros (a lista e a contagem usam as mesmas)
function condicoes({ gravidade, tipo, admin }) {
  let sql = 'where 1 = 1';
  const valores = [];
  if (gravidade) { sql += ' and r.gravidade = ?'; valores.push(gravidade); }
  if (tipo) { sql += ' and r.tipo = ?'; valores.push(tipo); }
  if (admin) { sql += ' and r.admin = ?'; valores.push(admin); }
  return { sql, valores };
}

module.exports = {
  async criar({ tipo, gravidade = 'info', admin = null, usuario = null, alvo = null, ip = null, detalhe = null }) {
    await db.query('insert into registos set ?', [{
      tipo, gravidade, admin, usuario,
      alvo: alvo ? String(alvo).slice(0, 255) : null,
      ip, detalhe: detalhe ? String(detalhe).slice(0, 500) : null,
    }]);
  },

  // quantos registos de um tipo houve nos últimos N minutos, por um campo (ip, alvo ou admin)
  async contarRecentes(tipo, campo, valor, minutos) {
    if (!['ip', 'alvo', 'admin'].includes(campo)) throw new Error('Campo inválido');
    const [[{ total }]] = await db.query(
      `select count(*) as total from registos
       where tipo = ? and ${campo} = ? and criado_em > now() - interval ? minute`,
      [tipo, valor, minutos]
    );
    return Number(total);
  },

  async listar({ gravidade = '', tipo = '', admin = null, limite = 50, inicio = 0 } = {}) {
    const { sql, valores } = condicoes({ gravidade, tipo, admin });
    const [linhas] = await db.query(
      `select r.id, r.tipo, r.gravidade, r.alvo, r.ip, r.detalhe,
              date_format(r.criado_em, '%d/%m/%Y %H:%i:%s') as quando,
              concat(a.nome, ' ', a.sobrenome) as agente, a.nip as agente_nip,
              u.nome_completo as usuario_nome
       from registos r
       left join administradores a on a.id = r.admin
       left join usuarios u on u.id = r.usuario
       ${sql}
       order by r.id desc limit ? offset ?`,
      [...valores, Number(limite), Number(inicio)]
    );
    return linhas;
  },

  async contar({ gravidade = '', tipo = '', admin = null } = {}) {
    const { sql, valores } = condicoes({ gravidade, tipo, admin });
    const [[{ total }]] = await db.query(`select count(*) as total from registos r ${sql}`, valores);
    return Number(total);
  },

  async resumo24h() {
    const [[linha]] = await db.query(
      `select sum(gravidade = 'critico') as criticos,
              sum(tipo = 'login_falhou') as falhas,
              sum(tipo = 'bloqueio_automatico') as bloqueios
       from registos where criado_em > now() - interval 24 hour`
    );
    return {
      criticos: Number(linha.criticos || 0),
      falhas: Number(linha.falhas || 0),
      bloqueios: Number(linha.bloqueios || 0),
    };
  },

  // IPs que neste momento estão acima do limite de tentativas falhadas
  async ipsBloqueados(limite, minutos) {
    const [linhas] = await db.query(
      `select ip, count(*) as tentativas, date_format(max(criado_em), '%H:%i') as ultima
       from registos
       where tipo = 'login_falhou' and criado_em > now() - interval ? minute
       group by ip having count(*) >= ? order by tentativas desc`,
      [minutos, limite]
    );
    return linhas;
  },
};
