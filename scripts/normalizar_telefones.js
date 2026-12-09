// Converte os telefones já guardados para o formato único (+244 923 456 789).
// Necessário uma vez em bases criadas antes da normalização; pode ser repetido sem efeito.
// Uso: node scripts/normalizar_telefones.js
const db = require('../configs/database');
const { normalizar } = require('../services/telefone');

async function normalizarTabela(tabela) {
  const [linhas] = await db.query(`select id, telefone from ${tabela}`);
  let alterados = 0;
  const problemas = [];
  for (const { id, telefone } of linhas) {
    const novo = normalizar(telefone);
    if (!novo) { problemas.push(`${tabela} #${id}: número inválido, fica como está`); continue; }
    if (novo === telefone) continue;
    try {
      await db.query(`update ${tabela} set telefone = ? where id = ?`, [novo, id]);
      alterados++;
    } catch (erro) {
      if (erro.code !== 'ER_DUP_ENTRY') throw erro;
      problemas.push(`${tabela} #${id}: o mesmo número já pertence a outra conta, fica como está`);
    }
  }
  console.log(`${tabela}: ${alterados} de ${linhas.length} telefones normalizados.`);
  for (const p of problemas) console.log(`  atenção — ${p}`);
}

(async () => {
  await normalizarTabela('usuarios');
  await normalizarTabela('administradores');
})()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
