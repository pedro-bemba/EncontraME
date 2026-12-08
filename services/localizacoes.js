const Provincias = require('../models/provincias');
const Municipios = require('../models/municipios');
const Bairros = require('../models/bairros');
const { ErroDeValidacao } = require('./erros');

const vazio = (valor) => !String(valor ?? '').trim();

// o município tem de pertencer à província e o bairro ao município;
// município e bairro são opcionais, mas não há bairro sem município
async function validar({ provincia, municipio, bairro }) {
  if (vazio(provincia)) throw new ErroDeValidacao('Escolha a província.');
  if (!(await Provincias.procurarPorId(provincia))) throw new ErroDeValidacao('Província inválida.');

  if (vazio(municipio)) {
    if (!vazio(bairro)) throw new ErroDeValidacao('Escolha o município do bairro.');
    return { provincia, municipio: null, bairro: null };
  }
  const m = await Municipios.procurarPorId(municipio);
  if (!m || String(m.provincia) !== String(provincia)) {
    throw new ErroDeValidacao('O município não pertence à província escolhida.');
  }

  if (vazio(bairro)) return { provincia, municipio, bairro: null };
  const b = await Bairros.procurarPorId(bairro);
  if (!b || String(b.municipio) !== String(municipio)) {
    throw new ErroDeValidacao('O bairro não pertence ao município escolhido.');
  }
  return { provincia, municipio, bairro };
}

module.exports = {
  provincias: () => Provincias.listarPorNome(),
  municipios: (provincia) => Municipios.listarPorProvincia(provincia),
  bairros: (municipio) => Bairros.listarPorMunicipio(municipio),
  // listas para preencher os campos já escolhidos quando a página é desenhada no servidor
  async opcoes({ provincia, municipio } = {}) {
    const [municipios, bairros] = await Promise.all([
      vazio(provincia) ? [] : Municipios.listarPorProvincia(provincia),
      vazio(municipio) ? [] : Bairros.listarPorMunicipio(municipio),
    ]);
    return { municipios, bairros };
  },
  validar,
};
