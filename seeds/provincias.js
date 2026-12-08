const db = require('../configs/database');

const provincias = [
  ['Bengo', 'Caxito'],
  ['Benguela', 'Benguela'],
  ['Bié', 'Cuíto'],
  ['Cabinda', 'Cabinda'],
  ['Cuando', 'Mavinga'],
  ['Cuanza Norte', "N'dalatando"],
  ['Cuanza Sul', 'Sumbe'],
  ['Cubango', 'Menongue'],
  ['Cunene', 'Ondjiva'],
  ['Huambo', 'Huambo'],
  ['Huíla', 'Lubango'],
  ['Icolo e Bengo', 'Catete'],
  ['Luanda', 'Luanda'],
  ['Lunda Norte', 'Dundo'],
  ['Lunda Sul', 'Saurimo'],
  ['Malanje', 'Malanje'],
  ['Moxico', 'Luena'],
  ['Moxico Leste', 'Cazombo'],
  ['Namibe', 'Moçâmedes'],
  ['Uíge', 'Uíge'],
  ['Zaire', "M'banza-Kongo"],
];

async function semear() {
  await db.query(
    `insert into provincias (nome, capital) values ?
     on duplicate key update capital = values(capital)`,
    [provincias]
  );
  console.log(`${provincias.length} províncias carregadas.`);
}

semear()
  .catch((erro) => {
    console.error(erro.message);
    process.exitCode = 1;
  })
  .finally(() => db.end());