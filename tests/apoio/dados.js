// Dados de teste: um agente, um cidadão e casos temporários, sempre apagados no fim.
// Os testes usam a base de dados do .env: nunca correm em produção.
const path = require('path');
const fs = require('fs');
const db = require('../../configs/database');
const administradores = require('../../services/administradores');
const { gerarHash } = require('../../services/senhas');

const RAIZ = path.join(__dirname, '..', '..');
const FOTO = 'teste-e2e.webp';
const AGENTE = { email: 'e2e-agente@teste.local', senha: 'senha-do-agente-e2e-1' };
const CIDADAO_DO_CASO = '+244 999 000 333';
// contas criadas pelos próprios testes do cidadão
const NUMERO_DO_CIDADAO = '999000111';
// identificadores usados em tentativas falhadas (registos a apagar no fim)
const ALVOS = [AGENTE.email, 'nao-existe@teste.local', 'ninguem-aqui@teste.local', '+244 923 000 000'];

async function preparar() {
  const [[luanda]] = await db.query("select id from provincias where nome = 'Luanda'");
  if (!luanda) throw new Error('Faltam as províncias: npm run seed:localizacoes');
  const admin = await administradores.registar({
    nome: 'Agente', sobrenome: 'E2E', bi: '999999999LA999', nip: 'E2E-TESTE', aniversario: '1985-01-01',
    telefone: '999 000 222', email: AGENTE.email, senha: AGENTE.senha, provincia: luanda.id,
  });
  const [u] = await db.query('insert into usuarios set ?', [{
    nome_completo: 'Cidadão E2E', telefone: CIDADAO_DO_CASO, senha: await gerarHash('x'.repeat(20)), aniversario: '1990-01-01', provincia: luanda.id,
  }]);
  fs.copyFileSync(path.join(RAIZ, 'assets/images/pessoas/1.webp'), path.join(RAIZ, 'assets/uploads/fotos', FOTO));
  const [p] = await db.query('insert into pessoas set ?', [{
    nome: 'Caso', sobrenome: 'E2E Admin', aniversario: '1970-01-01', foto: FOTO, usuario: u.insertId, relacao: 'familia', provincia: luanda.id,
  }]);
  const [c] = await db.query('insert into casos set ?', [{ pessoa: p.insertId }]);
  return { admin, usuario: u.insertId, pessoa: p.insertId, caso: c.insertId, luanda: luanda.id, ...AGENTE };
}

// 25 casos arquivados e 60 registos, para haver várias páginas no painel
async function prepararPaginas(dados) {
  for (let i = 1; i <= 25; i++) {
    const [p] = await db.query('insert into pessoas set ?', [{
      nome: `Paginada${String(i).padStart(2, '0')}`, sobrenome: 'E2E Admin', aniversario: '1980-01-01',
      foto: FOTO, usuario: dados.usuario, relacao: 'outro', provincia: dados.luanda,
    }]);
    await db.query('insert into casos set ?', [{ pessoa: p.insertId, estado: 'arquivado', admin: dados.admin }]);
  }
  for (let i = 1; i <= 60; i++) {
    await db.query('insert into registos set ?', [{ tipo: 'login', admin: dados.admin, alvo: AGENTE.email, detalhe: `E2E paginação ${i}` }]);
  }
}

async function apagarPessoasDe(usuarios) {
  if (!usuarios.length) return 0;
  const [pessoas] = await db.query('select id, foto from pessoas where usuario in (?)', [usuarios]);
  if (pessoas.length) {
    await db.query('delete from casos where pessoa in (?)', [pessoas.map((p) => p.id)]);
    await db.query('delete from pessoas where id in (?)', [pessoas.map((p) => p.id)]);
    for (const p of pessoas) fs.rmSync(path.join(RAIZ, 'assets/uploads/fotos', p.foto), { force: true });
  }
  return pessoas.length;
}

// apaga tudo o que os testes criaram, incluindo as tentativas falhadas (que bloqueariam o IP local)
async function limpar() {
  const [[agente]] = await db.query('select id from administradores where email = ?', [AGENTE.email]);
  const [cidadaos] = await db.query(
    "select id from usuarios where telefone = ? or replace(replace(telefone, ' ', ''), '+', '') like ?",
    [CIDADAO_DO_CASO, `%${NUMERO_DO_CIDADAO}`]
  );
  const ids = cidadaos.map((c) => c.id);
  const [registos] = await db.query(
    `delete from registos where alvo in (?) or admin = ? or usuario in (?) or alvo like ?`,
    [ALVOS, agente?.id ?? 0, ids.length ? ids : [0], `%${NUMERO_DO_CIDADAO.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}%`]
  );
  const pessoas = await apagarPessoasDe(ids);
  if (ids.length) await db.query('delete from usuarios where id in (?)', [ids]);
  if (agente) {
    await db.query('update casos set admin = null where admin = ?', [agente.id]);
    await db.query('delete from administradores where id = ?', [agente.id]);
  }
  fs.rmSync(path.join(RAIZ, 'assets/uploads/fotos', FOTO), { force: true });
  return { agente: agente ? 1 : 0, cidadaos: ids.length, pessoas, registos: registos.affectedRows };
}

module.exports = { preparar, prepararPaginas, limpar, fechar: () => db.end() };
