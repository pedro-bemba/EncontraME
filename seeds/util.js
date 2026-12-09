// utilidades partilhadas pelos seeds de demonstração
const { randomBytes } = require('crypto');
const { gerarHash } = require('../services/senhas');

function recusarEmProducao() {
  if (process.env.NODE_ENV === 'production') {
    console.error('Recusado: não gere dados de demonstração em produção.');
    process.exit(1);
  }
}

const escolher = (lista) => lista[Math.floor(Math.random() * lista.length)];
const entre = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const digitos = (n) => Array.from({ length: n }, () => entre(0, 9)).join('');
// contas de demonstração: a palavra-passe é aleatória e nunca é mostrada
const senhaAleatoria = () => gerarHash(randomBytes(24).toString('hex'));

function diasAtras(dias) {
  const data = new Date();
  data.setDate(data.getDate() - dias);
  data.setHours(entre(7, 20), entre(0, 59), entre(0, 59), 0);
  return data;
}

function nascimento(idade) {
  const data = new Date();
  data.setFullYear(data.getFullYear() - idade);
  data.setDate(data.getDate() - entre(1, 360));
  return data.toISOString().slice(0, 10);
}

module.exports = { recusarEmProducao, escolher, entre, digitos, senhaAleatoria, diasAtras, nascimento };
