const Provincias = require('../models/provincias');
const Municipios = require('../models/municipios');
const Bairros = require('../models/bairros');

module.exports = {
  provincias: () => Provincias.listarPorNome(),
  municipios: (provincia) => Municipios.listarPorProvincia(provincia),
  bairros: (municipio) => Bairros.listarPorMunicipio(municipio),
};
