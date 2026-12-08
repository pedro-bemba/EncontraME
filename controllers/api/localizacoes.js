const localizacoes = require('../../services/localizacoes');

exports.provincias = async (req, res) => res.json(await localizacoes.provincias());
exports.municipios = async (req, res) => res.json(await localizacoes.municipios(req.params.id));
exports.bairros = async (req, res) => res.json(await localizacoes.bairros(req.params.id));
