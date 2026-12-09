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

// limites = { campo: [máximo, 'Rótulo'] }; evita erros da base com textos demasiado longos
function limitar(dados, limites) {
  for (const [campo, [maximo, rotulo]] of Object.entries(limites)) {
    if (String(dados[campo] ?? '').length > maximo) {
      throw new ErroDeValidacao(`${rotulo}: no máximo ${maximo} caracteres.`);
    }
  }
}

// data AAAA-MM-DD válida, entre 1900 e hoje
function exigirDataPassada(valor, mensagem = 'Data de nascimento inválida.') {
  const texto = String(valor ?? '');
  const data = new Date(texto);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto) || Number.isNaN(data.getTime())
    || data > new Date() || data.getFullYear() < 1900) {
    throw new ErroDeValidacao(mensagem);
  }
}

module.exports = { ErroDeValidacao, exigir, limitar, exigirDataPassada };
