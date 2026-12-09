const { randomBytes, scrypt, timingSafeEqual } = require('crypto');
const derivar = require('util').promisify(scrypt);

async function gerarHash(senha) {
  const sal = randomBytes(16).toString('hex');
  const hash = await derivar(senha, sal, 64);
  return `${sal}:${hash.toString('hex')}`;
}

async function conferir(senha, guardado) {
  const [sal, hash] = String(guardado || '').split(':');
  if (!sal || !hash) return false;
  const calculado = await derivar(senha, sal, 64);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calculado.length && timingSafeEqual(calculado, esperado);
}

// quando a conta não existe faz-se o mesmo cálculo: o tempo de resposta não revela
// que telefones ou emails estão registados
const hashFalso = gerarHash(randomBytes(16).toString('hex'));
async function conferirConta(senha, guardado) {
  if (!guardado) {
    await conferir(senha, await hashFalso);
    return false;
  }
  return conferir(senha, guardado);
}

module.exports = { gerarHash, conferir, conferirConta };
