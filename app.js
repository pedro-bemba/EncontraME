require('dotenv').config();
const path = require('path');
const express = require('express');
const session = require('express-session');
const LojaDeSessoes = require('./configs/sessoes');
const cabecalhos = require('./middlewares/cabecalhos');
const csrf = require('./middlewares/csrf');
const limitar = require('./middlewares/limitar');
const erros = require('./middlewares/erros');

if (!process.env.SESSION_SECRET) throw new Error('Defina SESSION_SECRET no .env');
const producao = process.env.NODE_ENV === 'production';

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.disable('x-powered-by');
// atrás de um proxy (Nginx, Cloudflare…) o IP real vem no X-Forwarded-For: TRUST_PROXY=1
if (process.env.TRUST_PROXY) {
  const valor = process.env.TRUST_PROXY;
  app.set('trust proxy', /^\d+$/.test(valor) ? Number(valor) : valor);
}

app.use(cabecalhos);
// limite geral por IP, contra inundação de pedidos
app.use(limitar({ nome: 'geral', maximo: 1200, minutos: 1 }));

// os motores de pesquisa não indexam a área da polícia, as entradas nem o reporte
app.get('/robots.txt', (req, res) => res.type('text/plain').send(
  'User-agent: *\nDisallow: /admin\nDisallow: /auth\nDisallow: /reportar\nDisallow: /api\nDisallow: /conta\nDisallow: /saude\n'
));

// os browsers pedem o ícone na raiz do site
app.get('/favicon.ico', (req, res) => res.sendFile(path.join(__dirname, 'assets', 'images', 'favicon', 'favicon.ico')));

// estado do serviço para monitorização (Uptime Kuma, cron, balanceador): o site e a base respondem?
const db = require('./configs/database');
app.get('/saude', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  try {
    await db.query('select 1');
    res.json({ estado: 'ok' });
  } catch {
    res.status(503).json({ estado: 'base de dados indisponível' });
  }
});

// só estas pastas são públicas; em produção o browser guarda-as durante uma hora
for (const pasta of ['css', 'js', 'images']) {
  app.use(`/${pasta}`, express.static(path.join(__dirname, 'assets', pasta), { maxAge: producao ? '1h' : 0 }));
}

// formulários pequenos: pedidos enormes são recusados antes de chegarem ao código
app.use(express.urlencoded({ extended: false, limit: '50kb', parameterLimit: 100 }));
app.use(express.json({ limit: '20kb' }));

app.use(session({
  // guardadas na base de dados: um reinício do servidor já não termina as sessões
  store: new LojaDeSessoes(),
  // o nome não revela a tecnologia; em produção, __Host- impede que subdomínios mexam no cookie
  name: producao ? '__Host-encontra' : 'encontra.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: producao,
    path: '/',
    maxAge: 2 * 60 * 60 * 1000,
  },
}));

app.use(csrf.proteger);
app.use(cabecalhos.semCache);

app.use((req, res, next) => {
  req.body ??= {};
  res.locals.conta = req.session.conta || null;
  next();
});

app.use('/', require('./routes/index'));
app.use('/auth', require('./routes/auth'));
app.use('/admin', require('./routes/private'));
app.use('/api', limitar({ nome: 'api', maximo: 120, minutos: 1 }), require('./routes/api'));

app.use(erros.naoEncontrado);
app.use(erros.tratar);

module.exports = app;
