const router = require('express').Router();
const auth = require('../controllers/web/auth');

router.get('/', auth.formulario);
router.post('/registar', auth.registar);
router.post('/entrar', auth.entrar);
router.post('/sair', auth.sair);

module.exports = router;
