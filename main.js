require('dotenv').config({ quiet: true });
require('./configs/producao')();
const app = require('./app');
const db = require('./configs/database');

const port = process.env.PORT || 3000;

// migrações que a aplicação precisa: sem elas nenhum pedido funcionaria, por isso o servidor
// não arranca e mostra o comando certo (o utilizador da aplicação não pode alterar tabelas)
const MIGRACOES = [
  ['select 1 from sessoes limit 1', 'schema/sessoes.sql'],
  ['select papel, ativo, trocar_senha from administradores limit 1', 'schema/agentes.sql'],
  ['select 1 from recuperacoes limit 1', 'schema/recuperacoes.sql'],
];

async function verificarMigracoes() {
  const faltam = [];
  for (const [consulta, ficheiro] of MIGRACOES) {
    try {
      await db.query(consulta);
    } catch (erro) {
      if (!['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(erro.code)) throw erro;
      faltam.push(ficheiro);
    }
  }
  if (!faltam.length) return;
  console.error('A base de dados precisa de ser atualizada. Execute:');
  for (const ficheiro of faltam) console.error(`  sudo mariadb ${process.env.DB_NAME || 'encontra_me'} < ${ficheiro}`);
  process.exit(1);
}

verificarMigracoes().then(() => {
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
