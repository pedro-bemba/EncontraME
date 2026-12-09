const router = require('express').Router();
const auth = require('../controllers/web/auth');
const recuperar = require('../controllers/web/recuperar');
const limitar = require('../middlewares/limitar');

// travão extra por IP, além do bloqueio por tentativas falhadas (services/seguranca)
const tentativasDeEntrada = limitar({ nome: 'entrar', maximo: 30, minutos: 15 });
// contra a criação de contas em massa por robôs
const novasContas = limitar({
  nome: 'registar', maximo: 20, minutos: 60,
  mensagem: 'Foram criadas demasiadas contas a partir desta ligação. Tente outra vez mais tarde.',
});

router.get('/', auth.formulario);
router.post('/registar', novasContas, auth.registar);
router.post('/entrar', tentativasDeEntrada, auth.entrar);
router.post('/sair', auth.sair);

// recuperação da palavra-passe por email
const pedidosDeRecuperacao = limitar({ nome: 'recuperar', maximo: 5, minutos: 15 });
router.get('/recuperar', recuperar.formulario);
router.post('/recuperar', pedidosDeRecuperacao, recuperar.pedir);
router.get('/redefinir/:codigo', recuperar.abrirLigacao);
router.get('/redefinir', recuperar.formularioNova);
router.post('/redefinir', limitar({ nome: 'redefinir', maximo: 10, minutos: 15 }), recuperar.redefinir);

module.exports = router;
