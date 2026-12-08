const router = require('express').Router();
const auth = require('../../controllers/private/auth');
const casos = require('../../controllers/private/casos');
const perfil = require('../../controllers/private/perfil');
const registos = require('../../controllers/private/registos');
const exigirAdmin = require('../../middlewares/exigirAdmin');
const carregarPainel = require('../../middlewares/carregarPainel');

router.get('/entrar', auth.formulario);
router.post('/entrar', auth.entrar);

router.use(exigirAdmin, carregarPainel);
router.get('/', casos.painel);
router.post('/casos/:id', casos.mudarEstado);
router.get('/perfil', perfil.ver);
router.post('/perfil/senha', perfil.alterarSenha);
router.get('/registos', registos.listar);

module.exports = router;
