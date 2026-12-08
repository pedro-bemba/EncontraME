class ErroDeValidacao extends Error {
  constructor(mensagem) {
    super(mensagem);
    this.status = 400;
  }
}

function exigir(dados, campos) {
  const faltam = campos.filter((c) => !String(dados[c] ?? '').trim());
  if (faltam.length) throw new ErroDeValidacao(`Campos obrigatórios: ${faltam.join(', ')}`);
}

module.exports = { ErroDeValidacao, exigir };
