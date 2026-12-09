// Saída de emergência: gera uma palavra-passe temporária para um agente ou gestor, a partir do
// servidor. Serve quando o único gestor perde a palavra-passe e ninguém lha pode redefinir na
// aplicação. Só funciona com acesso ao servidor e ao .env; a ação fica nos registos de segurança.
// Uso: node scripts/redefinir_gestor.js email@institucional [--ativar]
require('dotenv').config({ quiet: true });
const db = require('../configs/database');
const administradores = require('../services/administradores');
const Administradores = require('../models/administradores');
const Registos = require('../models/registos');

async function principal() {
  const email = String(process.argv[2] || '').trim().toLowerCase();
  if (!email || email.startsWith('--')) throw new Error('Uso: node scripts/redefinir_gestor.js email@institucional [--ativar]');

  const [[conta]] = await db.query('select id, nome, sobrenome, nip, papel, ativo from administradores where email = ?', [email]);
  if (!conta) throw new Error(`Não existe nenhum agente com o email ${email}.`);
  if (!conta.ativo) {
    if (!process.argv.includes('--ativar')) throw new Error('A conta está desativada. Repita com --ativar para a reativar também.');
    await Administradores.atualizar(conta.id, { ativo: true });
  }

  const senha = await administradores.redefinirSenha(conta.id);
  await Registos.criar({
    tipo: 'senha_redefinida', gravidade: 'critico', admin: conta.id, alvo: email,
    detalhe: `Redefinida no servidor (scripts/redefinir_gestor.js) por ${process.env.USER || 'utilizador desconhecido'}.`,
  });

  console.log(`${conta.papel === 'gestor' ? 'Gestor' : 'Agente'}: ${conta.nome} ${conta.sobrenome} (NIP ${conta.nip})`);
  console.log(`Palavra-passe temporária: ${senha}`);
  console.log('Na próxima entrada tem de ser trocada. As sessões abertas desta conta terminaram.');
}

principal()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
