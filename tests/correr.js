// Corre os testes de ponta a ponta: npm test
// Usa a base de dados do .env com dados temporários (um agente, um cidadão e casos de teste),
// que são sempre apagados no fim. Cada bateria tem um servidor novo, numa porta livre.
require('dotenv').config();
const path = require('path');
const net = require('net');
const { spawn } = require('child_process');
const dados = require('./apoio/dados');

if (process.env.NODE_ENV === 'production') {
  console.error('Recusado: os testes criam e apagam dados e não correm em produção.');
  process.exit(1);
}

const RAIZ = path.join(__dirname, '..');
const BATERIAS = ['cidadao', 'policia', 'seguranca', 'paginacao', 'contas', 'agentes', 'fotos', 'notificacoes'];

const portaLivre = () => new Promise((resolve) => {
  const s = net.createServer().listen(0, () => { const { port } = s.address(); s.close(() => resolve(port)); });
});

async function arrancarServidor() {
  const porta = await portaLivre();
  const processo = spawn(process.execPath, ['main.js'], {
    cwd: RAIZ, env: { ...process.env, PORT: String(porta), SMTP_HOST: '' }, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let erros = '';
  let saida = '';
  processo.stderr.on('data', (d) => { erros += d; });
  // sem SMTP, os emails aparecem na consola: os testes leem daqui as ligações de recuperação
  processo.stdout.on('data', (d) => { saida += d; });
  const url = `http://localhost:${porta}`;
  for (let i = 0; i < 50; i++) {
    try { await fetch(`${url}/robots.txt`); return { url, processo, erros: () => erros, saida: () => saida }; } catch { await new Promise((r) => setTimeout(r, 100)); }
  }
  processo.kill();
  throw new Error(`O servidor não arrancou:\n${erros}`);
}

async function main() {
  let falhas = 0;
  let total = 0;
  await dados.limpar();
  try {
    for (const nome of BATERIAS) {
      // cada bateria começa com dados novos (a da polícia muda a senha e bloqueia o IP)
      await dados.limpar();
      const d = await dados.preparar();
      const bateria = await import(path.join(__dirname, `${nome}.mjs`));
      if (bateria.precisaDePaginas) await dados.prepararPaginas(d);

      const servidor = await arrancarServidor();
      const resultados = [];
      const ok = (descricao, condicao, extra = '') => resultados.push({ descricao, passou: Boolean(condicao), extra });
      try {
        await bateria.default({ B: servidor.url, dados: d, ok, consola: servidor.saida });
      } catch (erro) {
        ok(`a bateria terminou com um erro: ${erro.message}`, false);
      } finally {
        servidor.processo.kill();
      }

      const falhadas = resultados.filter((r) => !r.passou);
      total += resultados.length;
      falhas += falhadas.length;
      console.log(`\n${falhadas.length ? '✗' : '✓'} ${bateria.titulo}: ${resultados.length - falhadas.length}/${resultados.length}`);
      for (const r of (process.argv.includes('--tudo') ? resultados : falhadas)) {
        console.log(`  ${r.passou ? 'ok   ' : 'FALHA'} ${r.descricao}${r.extra ? ` — ${r.extra}` : ''}`);
      }
      const erros = servidor.erros().split('\n').filter((l) => /\[erro [0-9a-f]{8}\]|Error/.test(l));
      if (erros.length) {
        falhas += 1;
        console.log('  erros na consola do servidor:\n   ', erros.slice(0, 5).join('\n    '));
      }
    }
  } finally {
    const limpo = await dados.limpar();
    await dados.fechar();
    console.log(`\nDados de teste apagados (${limpo.agentes} agentes, ${limpo.cidadaos} cidadãos, ${limpo.pessoas} pessoas, ${limpo.registos} registos).`);
  }
  console.log(falhas ? `\n${falhas} falha(s) em ${total} verificações.` : `\nTodas as ${total} verificações passaram.`);
  process.exitCode = falhas ? 1 : 0;
}

main().catch((erro) => {
  console.error(erro);
  process.exitCode = 1;
});
