require('dotenv').config({ quiet: true });
require('./configs/producao')();
const app = require('./app');
const db = require('./configs/database');


const { migracoesEmFalta, ERROS_DE_LIGACAO } = require('./configs/migracoes');

const port = process.env.PORT || 3000;

// sem as migrações nenhum pedido funcionaria: o servidor não arranca e mostra os comandos certos
// (o utilizador da aplicação não pode alterar tabelas)
async function verificarMigracoes() {
  const faltam = await migracoesEmFalta();
  if (!faltam.length) return;
  console.error('A base de dados precisa de ser atualizada. Execute:');
  for (const ficheiro of faltam) console.error(`  sudo mariadb ${process.env.DB_NAME || 'encontra_me'} < ${ficheiro}`);
  process.exit(1);
}

verificarMigracoes().catch((erro) => {
  const explicacao = ERROS_DE_LIGACAO[erro.code];
  if (!explicacao) throw erro;
  console.error(`Não foi possível ligar à base de dados. ${explicacao}`);
  process.exit(1);
}).then(() => {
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
