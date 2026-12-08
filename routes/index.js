const path = require('path');
const express = require('express');
const pessoas = require('../controllers/web/pessoas');
const reportar = require('../controllers/web/reportar');
const exigirUsuario = require('../middlewares/exigirUsuario');
const receberFoto = require('../middlewares/receberFoto');

const router = express.Router();

router.use('/fotos', express.static(path.join(__dirname, '..', 'assets', 'uploads', 'fotos')));
router.get('/', pessoas.inicio);
router.get('/reportar', exigirUsuario, reportar.formulario);
// o login é verificado antes de receber o ficheiro
router.post('/reportar', exigirUsuario, receberFoto, reportar.guardar);
router.get('/pessoas/:id', pessoas.detalhe);

module.exports = router;
