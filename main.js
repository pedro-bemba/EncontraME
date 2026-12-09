const app = require('./app');
const db = require('./configs/database');

const port = process.env.PORT || 3000;

// sem a tabela das sessões nenhum pedido funcionaria: melhor parar já com a instrução certa
async function verificarSessoes() {
  try {
    await db.query('select 1 from sessoes limit 1');
  } catch (erro) {
    if (erro.code !== 'ER_NO_SUCH_TABLE') throw erro;
    console.error('Falta a tabela das sessões. Execute: sudo mariadb encontra_me < schema/sessoes.sql');
    process.exit(1);
  }
}

verificarSessoes().then(() => {
  const servidor = app.listen(port, () => {
    console.log(`Servidor em http://localhost:${port}`);
  });

  // ao desligar (Ctrl+C, reinício do nodemon, systemd…) termina os pedidos em curso e fecha a base
  let aDesligar = false;
  for (const sinal of ['SIGINT', 'SIGTERM']) {
    process.on(sinal, () => {
      if (aDesligar) return;
      aDesligar = true;
      servidor.close(() => db.end().finally(() => process.exit(0)));
      // se algum pedido ficar preso, sai na mesma
      setTimeout(() => process.exit(0), 5000).unref();
    });
  }
});
