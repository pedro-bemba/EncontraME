const path = require('path');
const express = require('express');
const pessoas = require('../services/pessoas');
const localizacoes = require('../services/localizacoes');

const router = express.Router();

router.use('/fotos', express.static(path.join(__dirname, '..', 'assets', 'uploads', 'fotos')));

router.get('/', async (req, res, next) => {
  try {
    res.render('public/index', {
      titulo: 'Encontra-me',
      q: String(req.query.q || ''),
      provincia: String(req.query.provincia || ''),
      pessoas: await pessoas.pesquisar(req.query),
      provincias: await localizacoes.provincias(),
    });
  } catch (erro) {
    next(erro);
  }
});

router.get('/pessoas/:id', async (req, res, next) => {
  try {
    const pessoa = await pessoas.detalhe(req.params.id);
    if (!pessoa) return next();
    res.render('public/pessoa', { titulo: `${pessoa.nome} ${pessoa.sobrenome}`, pessoa });
  } catch (erro) {
    next(erro);
  }
});

router.get('/auth', async (req, res, next) => {
  try {
    res.render('public/auth', { titulo: 'Entrar', provincias: await localizacoes.provincias() });
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;
