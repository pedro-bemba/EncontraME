const router = require('express').Router();
const auth = require('../../controllers/private/auth');
const casos = require('../../controllers/private/casos');
const exigirAdmin = require('../../middlewares/exigirAdmin');

router.get('/entrar', auth.formulario);
router.post('/entrar', auth.entrar);

router.use(exigirAdmin);
router.get('/', casos.painel);
router.post('/casos/:id', casos.mudarEstado);

module.exports = router;
