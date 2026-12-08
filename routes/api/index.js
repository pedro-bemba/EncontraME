const router = require('express').Router();
const localizacoes = require('../../controllers/api/localizacoes');
const pessoas = require('../../controllers/api/pessoas');

router.get('/provincias', localizacoes.provincias);
router.get('/provincias/:id/municipios', localizacoes.municipios);
router.get('/municipios/:id/bairros', localizacoes.bairros);
router.get('/pessoas', pessoas.listar);
router.get('/pessoas/:id', pessoas.detalhe);

module.exports = router;
