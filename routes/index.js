const path = require('path');
const express = require('express');
const pessoas = require('../controllers/web/pessoas');
const reportar = require('../controllers/web/reportar');
const conta = require('../controllers/web/conta');
const exigirUsuario = require('../middlewares/exigirUsuario');
const receberFoto = require('../middlewares/receberFoto');
const csrf = require('../middlewares/csrf');
const limitar = require('../middlewares/limitar');

const router = express.Router();

router.use('/fotos', express.static(path.join(__dirname, '..', 'assets', 'uploads', 'fotos')));
router.get('/', pessoas.inicio);
router.get('/reportar', exigirUsuario, reportar.formulario);
// contra reportes em massa (spam) a partir de uma conta
const reportes = limitar({
  nome: 'reportar', maximo: 20, minutos: 60, chave: (req) => req.session.conta.id,
  mensagem: 'Registou demasiados casos na última hora. Se precisa de registar mais, contacte a polícia.',
});

// o login é verificado antes de receber o ficheiro; o código CSRF só existe depois de o ler
router.post('/reportar', exigirUsuario, reportes, receberFoto, csrf.verificar, reportar.guardar);
router.get('/pessoas/:id', pessoas.detalhe);

// os casos e a conta de quem reportou
router.get('/conta', exigirUsuario, conta.ver);
router.post('/conta/casos/:id/encontrada', exigirUsuario, conta.encontrada);
router.post('/conta/email', exigirUsuario, conta.email);
router.post('/conta/senha', exigirUsuario, conta.senha);

module.exports = router;
