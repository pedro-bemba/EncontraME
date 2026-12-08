const { randomBytes, scrypt, timingSafeEqual } = require('crypto');
const derivar = require('util').promisify(scrypt);

async function gerarHash(senha) {
  const sal = randomBytes(16).toString('hex');
  const hash = await derivar(senha, sal, 64);
  return `${sal}:${hash.toString('hex')}`;
}

async function conferir(senha, guardado) {
  const [sal, hash] = guardado.split(':');
  const calculado = await derivar(senha, sal, 64);
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex'));
}

module.exports = { gerarHash, conferir };
