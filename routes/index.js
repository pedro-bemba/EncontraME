const path = require('path');
const express = require('express');
const db = require('../configs/database');

const router = express.Router();

router.use('/fotos', express.static(path.join(__dirname, '..', 'assets', 'uploads', 'fotos')));

const listarProvincias = async () =>
  (await db.query('select id, nome from provincias order by nome'))[0];

// só casos em andamento são públicos; BI e contactos nunca são selecionados
const base = `
  select p.id, p.nome, p.sobrenome, p.foto, p.descricao,
         date_format(p.aniversario, '%d/%m/%Y') as nascimento,
         pr.nome as provincia_nome, m.nome as municipio_nome, b.nome as bairro_nome
  from pessoas p
  join provincias pr on pr.id = p.provincia
  left join municipios m on m.id = p.municipio
  left join bairros b on b.id = p.bairro
  where exists (select 1 from casos c where c.pessoa = p.id and c.estado = 'em andamento')`;

router.get('/', async (req, res, next) => {
  try {
    const q = String(req.query.q || '').trim();
    const provincia = String(req.query.provincia || '');
    let sql = base;
    const valores = [];
    if (q) {
      sql += " and concat(p.nome, ' ', p.sobrenome) like ?";
      valores.push(`%${q}%`);
    }
    if (provincia) {
      sql += ' and p.provincia = ?';
      valores.push(provincia);
    }
    const [pessoas] = await db.query(`${sql} order by p.criado_em desc limit 24`, valores);
    res.render('public/index', {
      titulo: 'Encontra-me', q, provincia, pessoas, provincias: await listarProvincias(),
    });
  } catch (erro) {
    next(erro);
  }
});

router.get('/pessoas/:id', async (req, res, next) => {
  try {
    const [[pessoa]] = await db.query(`${base} and p.id = ?`, [req.params.id]);
    if (!pessoa) return next();
    res.render('public/pessoa', { titulo: `${pessoa.nome} ${pessoa.sobrenome}`, pessoa });
  } catch (erro) {
    next(erro);
  }
});

router.get('/auth', async (req, res, next) => {
  try {
    res.render('public/auth', { titulo: 'Entrar', provincias: await listarProvincias() });
  } catch (erro) {
    next(erro);
  }
});

module.exports = router;
