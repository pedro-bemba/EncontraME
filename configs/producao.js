// Verificações ao arrancar em produção (NODE_ENV=production): erros impedem o arranque,
// avisos ficam no registo do serviço.
function verificarProducao() {
  if (process.env.NODE_ENV !== 'production') return;
  const erros = [];
  const avisos = [];

  if ((process.env.SESSION_SECRET || '').length < 32) {
    erros.push('SESSION_SECRET tem de ter pelo menos 32 caracteres aleatórios (ex.: openssl rand -hex 48).');
  }
  // em produção o cookie de sessão só vai por HTTPS; atrás do Nginx a aplicação só sabe que o
  // pedido veio por HTTPS se confiar no proxy: sem isto ninguém conseguiria entrar
  if (!process.env.TRUST_PROXY) {
    erros.push('TRUST_PROXY não está definido. A aplicação tem de estar atrás de um proxy HTTPS (Nginx): defina TRUST_PROXY=1.');
  }
  if (!/^https:\/\//.test(process.env.SITE_URL || '')) {
    avisos.push('SITE_URL não está definido com https:// — as ligações nos emails e nas partilhas usam o endereço do pedido.');
  }
  if (!process.env.SMTP_HOST) {
    avisos.push('SMTP_HOST não está definido — os emails (recuperação da palavra-passe e avisos) não são enviados.');
  }
  if (process.env.ADMIN_PASSWORD) {
    avisos.push('ADMIN_PASSWORD continua no .env: depois de criar o primeiro gestor, apague-a.');
  }

  for (const aviso of avisos) console.warn(`[produção] aviso: ${aviso}`);
  if (erros.length) {
    for (const erro of erros) console.error(`[produção] erro: ${erro}`);
    process.exit(1);
  }
}

module.exports = verificarProducao;
