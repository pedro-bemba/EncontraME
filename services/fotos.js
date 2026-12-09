// Fotos enviadas pelos cidadãos: validadas pelo conteúdo e regravadas antes de ficarem guardadas.
// Regravar remove os metadados (EXIF: localização GPS de onde a foto foi tirada, modelo do
// telemóvel, data), endireita a foto pela orientação da câmara, reduz o tamanho e converte para WebP.
const sharp = require('sharp');
const { ErroDeValidacao } = require('./erros');

const LADO_MAXIMO = 1200;
// recusa "bombas" de imagem: ficheiros pequenos que ocupariam gigabytes em memória
const PIXEIS_MAXIMOS = 40_000_000;

// pelo conteúdo do ficheiro, não pelo nome
function formato(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 12) return null;
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// devolve a foto pronta a guardar (WebP, sem metadados)
async function preparar(buffer) {
  if (!formato(buffer)) throw new ErroDeValidacao('Escolha uma foto JPG, PNG ou WebP.');
  try {
    return await sharp(buffer, { limitInputPixels: PIXEIS_MAXIMOS, failOn: 'error' })
      .rotate()
      .resize({ width: LADO_MAXIMO, height: LADO_MAXIMO, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw new ErroDeValidacao('Não foi possível ler esta foto. Tente outra, em JPG, PNG ou WebP.');
  }
}

module.exports = { formato, preparar, LADO_MAXIMO };
