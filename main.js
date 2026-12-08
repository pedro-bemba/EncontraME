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
  app.listen(port, () => {
    console.log(`Servidor em http://localhost:${port}`);
  });
});
