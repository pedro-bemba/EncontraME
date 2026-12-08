require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const LojaDeSessoes = require('./configs/sessoes');

if (!process.env.SESSION_SECRET) throw new Error('Defina SESSION_SECRET no .env');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

// os browsers pedem o ícone na raiz do site
app.get('/favicon.ico', (req, res) => res.sendFile(path.join(__dirname, 'assets', 'images', 'favicon', 'favicon.ico')));

// só estas pastas são públicas
for (const pasta of ['css', 'js', 'images']) {
  app.use(`/${pasta}`, express.static(path.join(__dirname, 'assets', pasta)));
}

app.use(session({
  // guardadas na base de dados: um reinício do servidor já não termina as sessões
  store: new LojaDeSessoes(),
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 2 * 60 * 60 * 1000,
  },
}));

app.use((req, res, next) => {
  req.body ??= {};
  res.locals.conta = req.session.conta || null;
  next();
});

app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./routes/private'));
app.use('/api', require('./routes/api'));

app.use((req, res) => res.status(404).send('Página não encontrada'));

app.use((erro, req, res, next) => {
  const status = erro.status || 500;
  if (status >= 500) console.error(erro);
  res.status(status).send(status >= 500 ? 'Erro interno' : erro.message);
});

module.exports = app;
