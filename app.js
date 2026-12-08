require('dotenv').config();
const path = require('path');
const express = require('express');
const indexRoutes = require('./routes/index');

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// só estas pastas são públicas (uploads fica de fora)
for (const pasta of ['css', 'js', 'images']) {
  app.use(`/${pasta}`, express.static(path.join(__dirname, 'assets', pasta)));
}

app.use('/', indexRoutes);

app.use((req, res) => res.status(404).send('Página não encontrada'));

module.exports = app;