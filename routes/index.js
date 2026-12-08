const router = require('express').Router();

router.get('/', (req, res) => {
  res.render('public/index', { titulo: 'Encontra-me' });
});

module.exports = router;