const router = require('express').Router();
const auth = require('../../controllers/private/auth');
const casos = require('../../controllers/private/casos');
const perfil = require('../../controllers/private/perfil');
const registos = require('../../controllers/private/registos');
const agentes = require('../../controllers/private/agentes');
const exigirGestor = require('../../middlewares/exigirGestor');
const exigirAdmin = require('../../middlewares/exigirAdmin');
const carregarPainel = require('../../middlewares/carregarPainel');
const limitar = require('../../middlewares/limitar');
const exigirComputador = require('../../middlewares/exigirComputador');

// só computadores; o aviso para telemóveis e tablets fica fora da regra
router.get('/computador', (req, res) => exigirComputador.mostrarAviso(req, res));
router.use(exigirComputador);

router.get('/entrar', auth.formulario);
router.post('/entrar', limitar({ nome: 'entrar-policia', maximo: 30, minutos: 15 }), auth.entrar);

router.use(exigirAdmin, carregarPainel);
router.get('/', casos.painel);
router.post('/casos/:id', casos.mudarEstado);
router.get('/perfil', perfil.ver);
router.post('/perfil/senha', perfil.alterarSenha);
router.get('/registos', registos.listar);

// gestão de agentes (só gestores)
router.get('/agentes', exigirGestor, agentes.listar);
router.get('/agentes/novo', exigirGestor, agentes.formulario);
router.post('/agentes', exigirGestor, agentes.criar);
router.post('/agentes/:id/estado', exigirGestor, agentes.mudarEstado);
router.post('/agentes/:id/senha', exigirGestor, agentes.redefinirSenha);

module.exports = router;
