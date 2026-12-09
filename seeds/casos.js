// 2.º passo dos dados de demonstração: abre um caso para cada pessoa que ainda não tem,
// com estados variados e atribuído aos administradores (agentes).
// Requer, por esta ordem: seeds/provincias.js, seeds/user_admin.js e seeds/pessoas.js.
const db = require('../configs/database');
const { recusarEmProducao, escolher, entre, digitos, senhaAleatoria, nascimento } = require('./util');

recusarEmProducao();

// pesos: a maioria dos casos ainda está aberta
const ESTADOS = [['em andamento', 45], ['resolvido', 25], ['arquivado', 12], ['cancelado', 10], ['falsamente reportado', 8]];

const OBSERVACOES = {
  'em andamento': ['Família contactada; a aguardar imagens de videovigilância.', 'Diligências no bairro em curso.', 'Hospitais e esquadras da zona consultados, sem resultado.', 'Pista recebida por telefone; a verificar.', null],
  resolvido: ['Pessoa encontrada em segurança e entregue à família.', 'Localizada num hospital; família informada.', 'Regressou a casa por meios próprios.'],
  arquivado: ['Sem novas pistas há mais de 90 dias; arquivado, pode ser reaberto.', 'Arquivado por falta de elementos.'],
  cancelado: ['Cancelado a pedido da família: a pessoa regressou antes da investigação.', 'Registo duplicado de outro caso.'],
  'falsamente reportado': ['Verificado que a pessoa não estava desaparecida.', 'Informação falsa; denunciante notificado.'],
};

// agentes extra, para os casos não ficarem todos com o mesmo administrador
const AGENTES_DEMO = [['Domingos', 'Kiala', 'DEMO-PN-101'], ['Luzia', 'Fernandes', 'DEMO-PN-102'], ['Afonso', 'Tchissola', 'DEMO-PN-103']];

function escolherEstado() {
  let sorteio = Math.random() * ESTADOS.reduce((t, [, p]) => t + p, 0);
  for (const [estado, peso] of ESTADOS) if ((sorteio -= peso) < 0) return estado;
  return ESTADOS[0][0];
}

async function agentes() {
  const [[{ total }]] = await db.query('select count(*) as total from administradores');
  if (!Number(total)) throw new Error('Execute primeiro: node seeds/user_admin.js');

  const [[{ provincia }]] = await db.query('select provincia from administradores order by id limit 1');
  for (const [i, [nome, sobrenome, nip]] of AGENTES_DEMO.entries()) {
    await db.query(
      `insert ignore into administradores
       (nome, sobrenome, bi, nip, aniversario, telefone, email, senha, provincia)
       values (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [nome, sobrenome, `${digitos(9)}LA${digitos(3)}`, nip, nascimento(entre(28, 50)),
        `+244 931 000 1${i}${i}`, `${nip.toLowerCase()}@demo.encontra-me.local`, await senhaAleatoria(), provincia]
    );
  }
  const [linhas] = await db.query('select id from administradores');
  return linhas.map((l) => l.id);
}

async function semear() {
  const [pessoas] = await db.query(
    `select p.id, p.criado_em from pessoas p
     where not exists (select 1 from casos c where c.pessoa = p.id)`
  );
  if (!pessoas.length) throw new Error('Não há pessoas sem caso. Execute primeiro: node seeds/pessoas.js');

  const ids = await agentes();
  const resumo = {};

  for (const pessoa of pessoas) {
    const estado = escolherEstado();
    const aberto = new Date(pessoa.criado_em);
    // casos abertos podem ainda não ter agente; os fechados têm sempre
    const agente = estado !== 'em andamento' || Math.random() < 0.7 ? escolher(ids) : null;
    const diasAberto = Math.max(0, Math.floor((Date.now() - aberto) / 86400000));
    const atualizado = agente ? new Date(aberto.getTime() + entre(0, diasAberto) * 86400000) : aberto;

    const [caso] = await db.query(
      `insert into casos (pessoa, admin, estado, observacao, criado_em, atualizado_em)
       values (?, ?, ?, ?, ?, ?)`,
      [pessoa.id, agente, estado, agente ? escolher(OBSERVACOES[estado]) : null, aberto, atualizado]
    );

    // a atualização feita pelo agente fica também nos registos de auditoria
    if (agente) {
      await db.query(
        `insert into registos (tipo, gravidade, admin, alvo, detalhe, criado_em)
         values ('caso_atualizado', 'info', ?, ?, ?, ?)`,
        [agente, `caso #${caso.insertId}`, `Estado: em andamento → ${estado}. (dados de demonstração)`, atualizado]
      );
    }
    resumo[estado] = (resumo[estado] || 0) + 1;
  }

  console.log(`${pessoas.length} casos criados:`);
  for (const [estado, total] of Object.entries(resumo)) console.log(`  ${estado}: ${total}`);
}

semear()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
