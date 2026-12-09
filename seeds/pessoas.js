// 1.º passo dos dados de demonstração: regista pessoas desaparecidas (e quem as reportou),
// usando as fotos de assets/images/pessoas como referência.
// Cada pessoa fica com província, município dessa província e, quando o município tem bairros,
// um bairro desse município. As pessoas de demonstração já existentes sem município são completadas.
// Uso: node seeds/pessoas.js [quantidade]   (por omissão 30; 0 só completa as existentes)
// Requer: seeds/provincias.js, seeds/municipios.js e seeds/bairros.js.
// Depois: node seeds/casos.js  — cada pessoa precisa de um caso para aparecer no site.
const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const db = require('../configs/database');
const { recusarEmProducao, escolher, entre, digitos, senhaAleatoria, diasAtras, nascimento } = require('./util');

recusarEmProducao();

const ORIGEM = path.join(__dirname, '..', 'assets', 'images', 'pessoas');
const DESTINO = path.join(__dirname, '..', 'assets', 'uploads', 'fotos');

// cada foto é a referência para o género, a idade e a aparência descrita
const REFERENCIAS = [
  { ficheiro: '1.webp', genero: 'f', idade: [50, 62], roupa: 'um casaco com capuz verde-escuro', cabelo: 'cabelo curto e grisalho' },
  { ficheiro: '2.webp', genero: 'f', idade: [19, 25], roupa: 'uma blusa clara', cabelo: 'cabelo curto e encaracolado' },
  { ficheiro: '3.webp', genero: 'm', idade: [21, 28], roupa: 'uma camisola bege', cabelo: 'cabelo curto' },
  { ficheiro: '4.webp', genero: 'f', idade: [30, 40], roupa: 'uma camisa branca e um lenço azul-claro', cabelo: 'cabelo comprido e encaracolado' },
  { ficheiro: '5.webp', genero: 'f', idade: [13, 17], roupa: 'uma blusa bege e uma mochila ao ombro', cabelo: 'cabelo muito curto' },
];

const NOMES = {
  f: ['Maria', 'Ana', 'Teresa', 'Luzia', 'Esperança', 'Domingas', 'Joana', 'Rosa', 'Isabel', 'Madalena', 'Feliciana', 'Celestina', 'Josefa', 'Helena', 'Albertina', 'Conceição', 'Filomena', 'Graça'],
  m: ['João', 'António', 'Manuel', 'Domingos', 'Pedro', 'Francisco', 'Afonso', 'Mateus', 'Paulo', 'Garcia', 'Lucas', 'Bernardo', 'Sebastião', 'Augusto', 'Fernando'],
};
const SOBRENOMES = ['dos Santos', 'Fernandes', 'Neto', 'Kiala', 'Mbala', 'Lukoki', 'Tchissola', 'Chipenda', 'Sapalo', 'Kassoma', 'Mendes', 'Gonçalves', 'da Silva', 'Cassule', 'Ngola', 'Kalunga', 'Muhongo', 'Bumba', 'Mavinga', 'Jamba'];

const LOCAIS = ['perto do mercado municipal', 'na paragem de táxis do bairro', 'à saída da escola', 'a caminho do trabalho', 'junto à igreja do bairro', 'na zona da praça central', 'à porta de casa'];
const QUANDO = ['ao fim da tarde', 'de manhã cedo', 'por volta do meio-dia', 'durante a noite', 'depois das aulas'];
const EXTRA = ['Não levava telemóvel.', 'Tem uma pequena cicatriz na mão esquerda.', 'Fala português e umbundu.', 'Fala português e kimbundu.', 'Pode estar desorientado(a).', 'Costuma frequentar o mercado da zona.', ''];

// quem reporta os desaparecimentos
const CIDADAOS_DEMO = ['Carlos Mendes', 'Joana Kassoma', 'Pedro Neto', 'Rosa Lukoki', 'Mateus Sapalo', 'Isabel Ngola'];
const PREFIXO_TELEFONE = '+244 923 100 20';

async function garantirCidadaos(provincia) {
  for (const [i, nome] of CIDADAOS_DEMO.entries()) {
    await db.query(
      `insert ignore into usuarios (nome_completo, telefone, senha, aniversario, provincia)
       values (?, ?, ?, ?, ?)`,
      [nome, `${PREFIXO_TELEFONE}${i}`, await senhaAleatoria(), nascimento(entre(25, 60)), provincia]
    );
  }
  const [linhas] = await db.query('select id from usuarios where telefone like ?', [`${PREFIXO_TELEFONE}%`]);
  return linhas.map((l) => l.id);
}

async function copiarFoto(ficheiro) {
  const nome = `${randomUUID()}${path.extname(ficheiro)}`;
  await fs.copyFile(path.join(ORIGEM, ficheiro), path.join(DESTINO, nome));
  return nome;
}

// carrega os municípios por província e os bairros por município
async function carregarLocalizacoes() {
  const [municipios] = await db.query('select id, nome, provincia from municipios');
  if (!municipios.length) throw new Error('Execute primeiro: node seeds/municipios.js');
  const [bairros] = await db.query('select id, nome, municipio from bairros');

  const agrupar = (lista, chave) => lista.reduce((mapa, item) => {
    if (!mapa.has(item[chave])) mapa.set(item[chave], []);
    mapa.get(item[chave]).push(item);
    return mapa;
  }, new Map());
  return { municipiosDe: agrupar(municipios, 'provincia'), bairrosDe: agrupar(bairros, 'municipio') };
}

// município da província e, se houver, bairro desse município;
// a maioria vai para municípios com bairros, para a demonstração ficar mais completa
function localizar(provincia, { municipiosDe, bairrosDe }) {
  const municipios = municipiosDe.get(provincia) || [];
  if (!municipios.length) return { municipio: null, bairro: null };
  const comBairros = municipios.filter((m) => bairrosDe.has(m.id));
  const municipio = comBairros.length && Math.random() < 0.75 ? escolher(comBairros) : escolher(municipios);
  const bairros = bairrosDe.get(municipio.id);
  return { municipio, bairro: bairros ? escolher(bairros) : null };
}

// pessoas de demonstração criadas antes de haver municípios e bairros
async function completarExistentes(cidadaos, locais) {
  const [pessoas] = await db.query(
    'select id, provincia from pessoas where municipio is null and usuario in (?)', [cidadaos]
  );
  for (const pessoa of pessoas) {
    const { municipio, bairro } = localizar(pessoa.provincia, locais);
    if (!municipio) continue;
    await db.query('update pessoas set municipio = ?, bairro = ? where id = ?', [municipio.id, bairro?.id ?? null, pessoa.id]);
  }
  return pessoas.length;
}

async function criarPessoa({ cidadaos, provincias, luanda, locais }) {
  const ref = escolher(REFERENCIAS);
  const idade = entre(...ref.idade);
  const menor = idade < 18;

  // cerca de 40% em Luanda, os restantes espalhados pelo país
  const provincia = Math.random() < 0.4 ? luanda : escolher(provincias);
  const { municipio, bairro } = localizar(provincia, locais);
  const onde = bairro ? `no bairro ${bairro.nome}, ${escolher(LOCAIS)}` : escolher(LOCAIS);

  const descricao = [
    `Visto(a) pela última vez ${onde}, ${escolher(QUANDO)}.`,
    `Tem ${ref.cabelo} e vestia ${ref.roupa}.`,
    escolher(EXTRA),
  ].filter(Boolean).join(' ').replace(/o\(a\)/g, ref.genero === 'f' ? 'a' : 'o');

  await db.query(
    `insert into pessoas
     (nome, sobrenome, bi, aniversario, foto, descricao, usuario, relacao, provincia, municipio, bairro, criado_em)
     values (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [escolher(NOMES[ref.genero]), escolher(SOBRENOMES),
      menor || Math.random() < 0.3 ? null : `${digitos(9)}LA${digitos(3)}`,
      nascimento(idade), await copiarFoto(ref.ficheiro), descricao, escolher(cidadaos),
      menor ? escolher(['familia', 'encarregado']) : escolher(['familia', 'familia', 'outro']),
      provincia, municipio?.id ?? null, bairro?.id ?? null, diasAtras(entre(0, 150))]
  );
}

async function semear() {
  const pedido = Number(process.argv[2] ?? 30);
  const quantidade = Number.isInteger(pedido) ? Math.max(0, Math.min(500, pedido)) : 30;

  const [provincias] = await db.query('select id, nome from provincias');
  if (!provincias.length) throw new Error('Execute primeiro: node seeds/provincias.js');
  const luanda = (provincias.find((p) => p.nome === 'Luanda') || provincias[0]).id;

  await fs.mkdir(DESTINO, { recursive: true });
  const contexto = {
    cidadaos: await garantirCidadaos(luanda),
    provincias: provincias.map((p) => p.id),
    luanda,
    locais: await carregarLocalizacoes(),
  };

  const completadas = await completarExistentes(contexto.cidadaos, contexto.locais);
  if (completadas) console.log(`${completadas} pessoas já existentes ficaram com município e bairro.`);

  for (let i = 0; i < quantidade; i++) await criarPessoa(contexto);
  if (quantidade) console.log(`${quantidade} pessoas registadas. Agora execute: node seeds/casos.js`);
}

semear()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
