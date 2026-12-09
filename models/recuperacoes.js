const db = require('../configs/database');

module.exports = {
  async criar({ usuario, hash, expira }) {
    await db.query('insert into recuperacoes set ?', [{ usuario, hash, expira }]);
  },
  // pedido válido: não usado e dentro do prazo
  async procurarValido(hash) {
    const [[linha]] = await db.query(
      'select id, usuario from recuperacoes where hash = ? and usado_em is null and expira > ?',
      [hash, Date.now()]
    );
    return linha || null;
  },
  // ao usar um pedido, os outros pedidos da mesma conta deixam de valer
  async marcarUsados(usuario) {
    await db.query('update recuperacoes set usado_em = now() where usuario = ? and usado_em is null', [usuario]);
  },
  async contarRecentes(usuario, minutos) {
    const [[{ total }]] = await db.query(
      'select count(*) as total from recuperacoes where usuario = ? and criado_em > now() - interval ? minute',
      [usuario, minutos]
    );
    return Number(total);
  },
};
