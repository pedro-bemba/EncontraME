const db = require('../configs/database');
const administradores = require('../services/administradores');

async function semear() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
  const [[luanda]] = await db.query("select id from provincias where nome = 'Luanda'");
  if (!luanda) throw new Error('Execute primeiro: node seeds/provincias.js');

  // dados de exemplo para desenvolvimento; troque pelos reais
  await administradores.registar({
    nome: 'Admin', sobrenome: 'Principal', bi: '000000000LA000', nip: 'ADMIN-001',
    aniversario: '1990-01-01', telefone: '900000000',
    email: ADMIN_EMAIL, senha: ADMIN_PASSWORD, provincia: luanda.id, papel: 'gestor',
  });
  console.log('Gestor criado: pode criar os outros agentes em /admin/agentes.');
}

semear()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
