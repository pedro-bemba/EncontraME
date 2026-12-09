// Os 326 municípios da divisão político-administrativa em vigor (Lei n.º 14/24, de 5 de setembro).
// Fonte: índice da lei, "Município de ..." por capítulo provincial.
// Requer: node seeds/provincias.js. Pode ser executado mais do que uma vez.
const db = require('../configs/database');

const MUNICIPIOS = {
  Bengo: ['Dande', 'Quibaxe', 'Muxaluando', 'Bula Atumba', 'Ambriz', 'Pango Aluquém', 'Barra do Dande', 'Piri', 'Quicunzo', 'Nambuangongo', 'Úcua', 'Panguíla'],
  Benguela: ['Benguela', 'Ganda', 'Lobito', 'Catumbela', 'Bocoio', 'Balombo', 'Cubal', 'Baía Farta', 'Caimbambo', 'Chongorói', 'Egito Praia', 'Chindumbo', 'Dombe Grande', 'Capupa', 'Biópio', 'Chila', 'Chicuma', 'Babaera', 'Iambala', 'Catengue', 'Bolonguera', 'Canhamela', 'Navegantes'],
  'Bié': ['Andulo', 'Chitembo', 'Cuito', 'Camacupa', 'Chinguar', 'Catabola', 'Cunhinga', 'Cuemba', 'Nharêa', 'Luando', 'Ringoma', 'Mumbué', 'Calucinga', 'Chicala', 'Chipeta', 'Umpulo', 'Lúbia', 'Cambândua', 'Belo Horizonte'],
  Cabinda: ['Cabinda', 'Cacongo', 'Buco Zau', 'Belize', 'Miconje', 'Massabi', 'Necuto', 'Tando Zinze', 'Liambo', 'Ngoio'],
  Cuando: ['Cuito Cuanavale', 'Dirico', 'Mavinga', 'Rivungo', 'Xipundo', 'Dima', 'Luiana', 'Mucusso', 'Luengue'],
  'Cuanza Norte': ['Cazengo', 'Golungo Alto', 'Cambambe', 'Samba Caju', 'Ambaca', 'Lucala', 'Banga', 'Bolongongo', 'Quiculungo', 'Ngonguembo', 'Massangano', 'Cêrca', 'Tango', 'Terreiro', 'Aldeia Nova', 'Caculo Cabaça', 'Luinga'],
  'Cuanza Sul': ['Sumbe', 'Calulo', 'Gabela', 'Cassongue', 'Porto Amboím', 'Quibala', 'Seles', 'Waku Kungo', 'Mussende', 'Quilenda', 'Ebo', 'Conda', 'Quirimbo', 'Munenga', 'Quissongo', 'Gungo', 'Sanga', 'Gangula', 'Pambangala', 'Condé', 'Amboiva', 'Lonhe', 'Quenha', 'Boa Entrada'],
  Cubango: ['Menongue', 'Cuchi', 'Calai', 'Nancova', 'Cuangar', 'Savate', 'Caiundo', 'Longa', 'Cutato', 'Chinguanja', 'Mavengue'],
  Cunene: ['Ombadja', 'Cuanhama', 'Curoca', 'Cahama', 'Cuvelai', 'Namacunde', 'Chiéde', 'Nehone', 'Humbe', 'Mupa', 'Naulila', 'Chitado', 'Cafima', 'Chissuata'],
  Huambo: ['Bailundo', 'Huambo', 'Londuimbali', 'Caála', 'Chicala Choloanga', 'Cachiungo', 'Mungo', 'Longonjo', 'Ucuma', 'Ecunha', 'Chinjenje', 'Bimbe', 'Sambo', 'Galanga', 'Alto Hama', 'Chilata', 'Cuima'],
  'Huíla': ['Caconda', 'Gambos', 'Humpata', 'Lubango', 'Cuvango', 'Quipungo', 'Chibia', 'Quilengues', 'Caluquembe', 'Matala', 'Jamba Mineira', 'Chipindo', 'Chicomba', 'Cacula', 'Dongo', 'Hoque', 'Capelongo', 'Chituto', 'Capunda Cavilongo', 'Viti Vivali', 'Galangue', 'Palanca', 'Chicungo'],
  'Icolo e Bengo': ['Catete', 'Quiçama', 'Calumbo', 'Cabiri', 'Cabo Ledo', 'Bom Jesus', 'Sequele'],
  Luanda: ['Ingombota', 'Cacuaco', 'Cazenga', 'Viana', 'Belas', 'Kilamba Kiaxi', 'Talatona', 'Mussulo', 'Sambizanga', 'Rangel', 'Maianga', 'Samba', 'Camama', 'Mulenvos', 'Kilamba', 'Hoji ya Henda'],
  'Lunda Norte': ['Cuilo', 'Dundo', 'Lubalo', 'Capenda Camulemba', 'Cuango', 'Lucapa', 'Cambulo', 'Xá Muteba', 'Caungula', 'Lóvua', 'Chitato', 'Xá Cassau', 'Camaxilo', 'Luangue', 'Luremo', 'Canzar', 'Cassanje Calucala', 'Mussungue', 'Cafunfo'],
  'Lunda Sul': ['Saurimo', 'Muconda', 'Cacolo', 'Dala', 'Chiluage', 'Cassai-Sul', 'Xassengue', 'Alto Chicapa', 'Sombo', 'Muriege', 'Luma Cassai', 'Cazage', 'Muangueji', 'Cassengo'],
  Malanje: ['Calandula', 'Malanje', 'Cacuso', 'Massango', 'Marimba', 'Quela', 'Quirima', 'Cangandala', 'Cahombo', 'Kunda dya Baze', 'Cambundi Catembo', 'Caculama', 'Kiwaba Nzoji', 'Luquembo', 'Cateco Cangola', 'Mbanji ya Ngola', 'Cuale', 'Pungu a Ndongo', 'Ngola Luiji', 'Quihuhu', 'Xandel', 'Cambo Suinginge', 'Milando', 'Quitapa', 'Capunda', 'Muquixe', 'Quêssua'],
  Moxico: ['Luena', 'Cangamba', 'Lumbala Nguimbo', 'Camanongue', 'Léua', 'Lutembo', 'Lucusse', 'Cangumbe', 'Chiúme', 'Alto Cuito', 'Ninda', 'Lutuai'],
  'Moxico Leste': ['Cazombo', 'Luacano', 'Cameia', 'Luau', 'Nana Candundo', 'Macondo', 'Caianda', 'Lóvua do Zambeze', 'Lago Dilolo'],
  Namibe: ['Moçâmedes', 'Tômbwa', 'Bibala', 'Virei', 'Camucuio', 'Lucira', 'Iona', 'Sacomar', 'Cacimbas'],
  'Uíge': ['Dange Quitexe', 'Bungo', 'Ambuíla', 'Negage', 'Puri', 'Maquela do Zombo', 'Damba', 'Sanza Pombo', 'Bembe', 'Milunga', 'Songo', 'Quimbele', 'Cangola', 'Uíge', 'Mucaba', 'Nova Esperança', 'Sacandica', 'Nsosso', 'Lucunga', 'Quipedro', 'Massau', 'Vista Alegre', 'Alto Zaza'],
  Zaire: ['Soyo', 'Mbanza Kongo', 'Nzeto', 'Tomboco', 'Cuimba', 'Nóqui', 'Luvo', 'Lufico', 'Quêlo', 'Serra de Canda', 'Quindeje'],
};

async function semear() {
  const [provincias] = await db.query('select id, nome from provincias');
  if (!provincias.length) throw new Error('Execute primeiro: node seeds/provincias.js');
  const idDe = new Map(provincias.map((p) => [p.nome, p.id]));

  const faltam = Object.keys(MUNICIPIOS).filter((nome) => !idDe.has(nome));
  if (faltam.length) throw new Error(`Províncias em falta na base: ${faltam.join(', ')}. Execute node seeds/provincias.js`);

  const linhas = Object.entries(MUNICIPIOS)
    .flatMap(([provincia, nomes]) => nomes.map((nome) => [nome, idDe.get(provincia)]));
  // a chave única (provincia, nome) evita duplicados ao repetir o seed
  await db.query('insert ignore into municipios (nome, provincia) values ?', [linhas]);

  const [[{ total }]] = await db.query('select count(*) as total from municipios');
  console.log(`${linhas.length} municípios carregados (${total} na base).`);
}

semear()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());
