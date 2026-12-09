// Prepara e verifica o ambiente de desenvolvimento: npm run preparar
//   --demo             carrega pessoas e casos de demonstração se a base não tiver nenhuma
//   --sql-utilizador   escreve o SQL que cria o utilizador da base do .env; usar assim:
//                      npm run --silent preparar -- --sql-utilizador | sudo mariadb
const fs = require('fs');
const path = require('path');
const { randomBytes } = require('crypto');
const { spawnSync } = require('child_process');

const RAIZ = path.join(__dirname, '..');
const ENV = path.join(RAIZ, '.env');
const EXEMPLO = path.join(RAIZ, '.env.example');
const opcoes = new Set(process.argv.slice(2));

const ok = (texto) => console.log(`  ✓ ${texto}`);
const aviso = (texto) => console.log(`  ! ${texto}`);
const falta = (texto) => console.log(`  ✗ ${texto}`);

// lê o .env sem o alterar
const lerEnv = () => Object.fromEntries(
  fs.readFileSync(ENV, 'utf8').split('\n')
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
);
// muda uma variável do .env mantendo o resto do ficheiro
function escreverEnv(chave, valor) {
  const texto = fs.readFileSync(ENV, 'utf8');
  const linha = new RegExp(`^${chave}=.*$`, 'm');
  fs.writeFileSync(ENV, linha.test(texto) ? texto.replace(linha, `${chave}=${valor}`) : `${texto.trimEnd()}\n${chave}=${valor}\n`, { mode: 0o600 });
}

function prepararEnv() {
  console.log('Configuração (.env)');
  if (!fs.existsSync(ENV) || !fs.readFileSync(ENV, 'utf8').trim()) {
    fs.copyFileSync(EXEMPLO, ENV);
    fs.chmodSync(ENV, 0o600);
    ok('.env criado a partir do .env.example');
  }
  let env = lerEnv();
  if ((env.SESSION_SECRET || '').length < 32) {
    escreverEnv('SESSION_SECRET', randomBytes(48).toString('hex'));
    ok('SESSION_SECRET gerado');
  }
  if (!env.SITE_URL) {
    escreverEnv('SITE_URL', `http://localhost:${env.PORT || 3000}`);
    ok('SITE_URL definido para o endereço local');
  }
  if (!env.DB_USER) {
    escreverEnv('DB_USER', 'encontra_dev');
    escreverEnv('DB_PASSWORD', randomBytes(24).toString('hex'));
    ok('DB_USER e DB_PASSWORD gerados (utilizador encontra_dev)');
  }
  env = lerEnv();
  if (env.NODE_ENV === 'production') aviso('NODE_ENV=production: isto prepara um ambiente de desenvolvimento.');
  if (env.TRUST_PROXY && env.NODE_ENV !== 'production') {
    aviso('TRUST_PROXY está definido, mas sem proxy à frente qualquer pessoa pode inventar o próprio IP (X-Forwarded-For) e contornar os bloqueios. Em desenvolvimento deixe-o vazio.');
  }
  if (!env.SMTP_HOST) ok('sem SMTP: os emails aparecem na consola do npm run dev');
  try {
    if ((fs.statSync(ENV).mode & 0o077) !== 0) {
      fs.chmodSync(ENV, 0o600);
      ok('permissões do .env reduzidas a 600 (só o seu utilizador)');
    }
  } catch { /* sistemas sem permissões POSIX */ }
  return env;
}

// SQL para criar o utilizador da base (só leitura e escrita de dados)
function sqlUtilizador(env) {
  const nome = env.DB_USER.replace(/'/g, "''");
  const senha = env.DB_PASSWORD.replace(/'/g, "''");
  const base = (env.DB_NAME || 'encontra_me').replace(/`/g, '');
  return [
    `create user if not exists '${nome}'@'localhost' identified by '${senha}';`,
    `alter user '${nome}'@'localhost' identified by '${senha}';`,
    `grant select, insert, update, delete on \`${base}\`.* to '${nome}'@'localhost';`,
    'flush privileges;',
  ].join('\n');
}

const correr = (args) => spawnSync(process.execPath, args, { cwd: RAIZ, stdio: 'inherit' }).status === 0;

async function verificarBase(env) {
  console.log('\nBase de dados');
  require('dotenv').config({ path: ENV, quiet: true, override: true });
  const db = require('../configs/database');
  const { migracoesEmFalta, ERROS_DE_LIGACAO } = require('../configs/migracoes');
  try {
    let faltam;
    try {
      faltam = await migracoesEmFalta();
    } catch (erro) {
      if (erro.code === 'ER_BAD_DB_ERROR') {
        falta(`a base "${env.DB_NAME}" não existe. Crie-a com:\n      sudo mariadb < schema/encontra_me.sql`);
        return false;
      }
      if (['ER_ACCESS_DENIED_ERROR', 'ER_DBACCESS_DENIED_ERROR'].includes(erro.code)) {
        falta(`${ERROS_DE_LIGACAO[erro.code]} Para criar este utilizador na MariaDB:\n      npm run --silent preparar -- --sql-utilizador | sudo mariadb`);
        return false;
      }
      if (ERROS_DE_LIGACAO[erro.code]) { falta(ERROS_DE_LIGACAO[erro.code]); return false; }
      throw erro;
    }
    ok(`ligação a ${env.DB_NAME} como ${env.DB_USER}`);
    if (faltam.length) {
      falta(`migrações em falta:\n${faltam.map((f) => `      sudo mariadb ${env.DB_NAME} < ${f}`).join('\n')}`);
      return false;
    }
    ok('migrações aplicadas');

    const contar = async (sql) => Number((await db.query(sql))[0][0].n);
    if (!(await contar('select count(*) as n from bairros'))) {
      console.log('    a carregar províncias, municípios e bairros…');
      if (!correr(['seeds/provincias.js']) || !correr(['seeds/municipios.js']) || !correr(['seeds/bairros.js'])) return false;
    }
    ok(`${await contar('select count(*) as n from provincias')} províncias, ${await contar('select count(*) as n from municipios')} municípios, ${await contar('select count(*) as n from bairros')} bairros`);

    if (!(await contar("select count(*) as n from administradores where papel = 'gestor' and ativo"))) {
      if (env.ADMIN_EMAIL && (env.ADMIN_PASSWORD || '').length >= 12) {
        if (!correr(['seeds/user_admin.js'])) return false;
        ok(`gestor criado: ${env.ADMIN_EMAIL}`);
      } else {
        falta('não há nenhum gestor. Preencha ADMIN_EMAIL e ADMIN_PASSWORD (12+ caracteres) no .env e repita.');
        return false;
      }
    } else {
      ok(`${await contar("select count(*) as n from administradores where papel = 'gestor' and ativo")} gestor(es) ativo(s)`);
      if (env.ADMIN_EMAIL && env.ADMIN_PASSWORD) {
        const { autenticar } = require('../services/administradores');
        const conta = await autenticar(env.ADMIN_EMAIL.trim().toLowerCase(), env.ADMIN_PASSWORD);
        if (conta && !conta.desativada) ok('ADMIN_EMAIL e ADMIN_PASSWORD entram na área da polícia');
        else aviso(`ADMIN_PASSWORD não é a palavra-passe atual de ${env.ADMIN_EMAIL} (só serve para criar o gestor).\n      Se não souber a atual: node scripts/redefinir_gestor.js ${env.ADMIN_EMAIL}`);
      }
    }

    const pessoas = await contar('select count(*) as n from pessoas');
    if (!pessoas && opcoes.has('--demo')) {
      console.log('    a carregar dados de demonstração…');
      if (!correr(['seeds/pessoas.js']) || !correr(['seeds/casos.js'])) return false;
    }
    const total = await contar('select count(*) as n from pessoas');
    if (total) ok(`${total} pessoas registadas`);
    else aviso('ainda não há pessoas registadas. Para dados de demonstração: npm run preparar -- --demo');
    return true;
  } finally {
    await db.end();
  }
}

async function principal() {
  if (opcoes.has('--sql-utilizador')) {
    if (!fs.existsSync(ENV)) prepararEnv();
    process.stdout.write(`${sqlUtilizador(lerEnv())}\n`);
    return;
  }
  console.log('Encontra-me — preparar o ambiente de desenvolvimento\n');
  const env = prepararEnv();
  if (!(await verificarBase(env))) {
    console.log('\nCorrija o que está marcado com ✗ e volte a correr: npm run preparar');
    process.exitCode = 1;
    return;
  }
  console.log('\nTudo pronto.\n  npm run dev   servidor em', env.SITE_URL || `http://localhost:${env.PORT || 3000}`, '\n  npm test      testes de ponta a ponta');
}

principal().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
