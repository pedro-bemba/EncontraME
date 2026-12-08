// Bairros dos principais municípios urbanos.
// Não há uma lista oficial completa de bairros: esta lista é parcial, serve para começar,
// e pode ser alargada à medida que for preciso. Os restantes municípios ficam sem bairros
// e as pessoas registadas lá ficam só com a província e o município.
// Requer: node seeds/provincias.js e node seeds/municipios.js. Pode ser executado mais do que uma vez.
const db = require('../configs/database');

// província → município → bairros
const BAIRROS = {
  Luanda: {
    Ingombota: ['Ingombotas', 'Kinaxixi', 'Maculusso', 'Coqueiros', 'Ilha de Luanda', 'Patrice Lumumba'],
    Maianga: ['Maianga', 'Alvalade', 'Cassequel', 'Prenda', 'Rocha Pinto', 'Catambor'],
    Rangel: ['Rangel', 'Terra Nova', 'Precol', 'Combatentes', 'Marçal'],
    Sambizanga: ['Sambizanga', 'São Paulo', 'Bairro Operário', 'Ngola Kiluanje', 'Mota'],
    Cazenga: ['Cazenga', 'Tala Hady', 'Cariango', 'Kalawenda'],
    'Hoji ya Henda': ['Hoji ya Henda', 'Mabor', 'Asa Branca'],
    'Kilamba Kiaxi': ['Palanca', 'Golfe', 'Sapú', 'Neves Bendinha'],
    Kilamba: ['Centralidade do Kilamba'],
    Talatona: ['Talatona', 'Futungo de Belas', 'Lar do Patriota', 'Morro Bento'],
    Camama: ['Camama', 'Calemba 2'],
    Belas: ['Benfica', 'Ramiros', 'Barra do Kwanza'],
    Mussulo: ['Mussulo'],
    Samba: ['Samba', 'Corimba', 'Gamek'],
    Viana: ['Viana', 'Zango', 'Estalagem', 'Kikuxi'],
    Cacuaco: ['Cacuaco', 'Kicolo', 'Funda', 'Paraíso'],
    Mulenvos: ['Mulenvos de Baixo', 'Mulenvos de Cima'],
  },
  Benguela: {
    Benguela: ['Cotel', 'Massangarala', 'Calomanga'],
    Lobito: ['Restinga', 'Compão', 'Caponte', 'Alto Liro', 'Bela Vista'],
  },
  Huambo: {
    Huambo: ['Cidade Alta', 'São Pedro', 'Bairro Académico'],
  },
  'Huíla': {
    Lubango: ['Mitcha', 'Lalula', 'Tchioco', 'Mapunda', 'Comercial'],
  },
  Cabinda: {
    Cabinda: ['Lombo Lombo', 'Simulambuco', 'Chiweca'],
  },
  Malanje: {
    Malanje: ['Maxinde', 'Vila Matilde', 'Canâmbua', 'Carreira de Tiro'],
  },
  Namibe: {
    'Moçâmedes': ['Torre do Tombo', 'Forte Santa Rita', '5 de Abril'],
  },
};

async function semear() {
  const [municipios] = await db.query(
    `select m.id, m.nome, p.nome as provincia
     from municipios m join provincias p on p.id = m.provincia`
  );
  if (!municipios.length) throw new Error('Execute primeiro: node seeds/municipios.js');
  const idDe = new Map(municipios.map((m) => [`${m.provincia}/${m.nome}`, m.id]));

  const linhas = [];
  const faltam = [];
  for (const [provincia, porMunicipio] of Object.entries(BAIRROS)) {
    for (const [municipio, nomes] of Object.entries(porMunicipio)) {
      const id = idDe.get(`${provincia}/${municipio}`);
      if (!id) faltam.push(`${municipio} (${provincia})`);
      else linhas.push(...nomes.map((nome) => [nome, id]));
    }
  }
  if (faltam.length) throw new Error(`Municípios em falta na base: ${faltam.join(', ')}`);

  // a chave única (municipio, nome) evita duplicados ao repetir o seed
  await db.query('insert ignore into bairros (nome, municipio) values ?', [linhas]);
  const [[{ total }]] = await db.query('select count(*) as total from bairros');
  console.log(`${linhas.length} bairros carregados (${total} na base).`);
}

semear()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
