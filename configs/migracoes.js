// Migrações de que a aplicação precisa: [consulta que só funciona depois de aplicada, ficheiro]
const db = require('./database');

const MIGRACOES = [
  ['select 1 from sessoes limit 1', 'schema/sessoes.sql'],
  ['select papel, ativo, trocar_senha from administradores limit 1', 'schema/agentes.sql'],
  ['select 1 from recuperacoes limit 1', 'schema/recuperacoes.sql'],
];

// devolve os ficheiros das migrações em falta (erros de ligação são lançados)
async function migracoesEmFalta() {
  const faltam = [];
  for (const [consulta, ficheiro] of MIGRACOES) {
    try {
      await db.query(consulta);
    } catch (erro) {
      if (!['ER_NO_SUCH_TABLE', 'ER_BAD_FIELD_ERROR'].includes(erro.code)) throw erro;
      faltam.push(ficheiro);
    }
  }
  return faltam;
}

// erros de ligação, com o que corrigir no .env
const ERROS_DE_LIGACAO = {
  ER_ACCESS_DENIED_ERROR: 'Acesso negado: confirme DB_USER e DB_PASSWORD no .env.',
  ER_DBACCESS_DENIED_ERROR: 'O utilizador não tem acesso a esta base: confirme DB_NAME e as permissões.',
  ER_BAD_DB_ERROR: `A base "${process.env.DB_NAME}" não existe: crie-a com sudo mariadb < schema/encontra_me.sql (ou confirme DB_NAME no .env).`,
  ECONNREFUSED: 'A base de dados não responde: confirme que a MariaDB está a correr e DB_HOST/DB_PORT no .env.',
  ENOTFOUND: 'DB_HOST no .env não existe.',
};

module.exports = { migracoesEmFalta, ERROS_DE_LIGACAO };
