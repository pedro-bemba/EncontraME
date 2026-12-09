// Limita o número de pedidos num intervalo de tempo (contra abuso e ataques de força bruta).
// Os contadores ficam em memória: chega para um servidor; com vários processos, usar Redis.
const contadores = new Map();

setInterval(() => {
  const agora = Date.now();
  for (const [chave, c] of contadores) if (c.fim <= agora) contadores.delete(chave);
}, 60 * 1000).unref();

// nome: distingue os limites; chave(req): quem é contado (IP por omissão)
module.exports = ({ nome, maximo, minutos, chave = (req) => req.ip, mensagem }) => (req, res, next) => {
  const id = `${nome}:${chave(req)}`;
  const agora = Date.now();
  let c = contadores.get(id);
  if (!c || c.fim <= agora) {
    c = { total: 0, fim: agora + minutos * 60 * 1000 };
    contadores.set(id, c);
  }
  c.total += 1;
  if (c.total <= maximo) return next();

  res.set('Retry-After', String(Math.ceil((c.fim - agora) / 1000)));
  const erro = new Error(mensagem || 'Demasiados pedidos. Aguarde alguns minutos e tente outra vez.');
  erro.status = 429;
  erro.publica = true;
  return next(erro);
};
