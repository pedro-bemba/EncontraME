// Remove os metadados (EXIF com a localização GPS, modelo do telemóvel, data) das fotos já
// guardadas, regravando-as no mesmo formato e com o mesmo nome. As fotos novas já chegam limpas.
// Uso: node scripts/limpar_metadados_fotos.js [--simular]
const fs = require('fs/promises');
const path = require('path');
const sharp = require('sharp');

const PASTA = path.join(__dirname, '..', 'assets', 'uploads', 'fotos');
const simular = process.argv.includes('--simular');
const FORMATOS = { '.jpg': 'jpeg', '.jpeg': 'jpeg', '.png': 'png', '.webp': 'webp' };

(async () => {
  let vistas = 0;
  let limpas = 0;
  for (const nome of await fs.readdir(PASTA)) {
    const formato = FORMATOS[path.extname(nome).toLowerCase()];
    if (!formato) continue;
    vistas++;
    const ficheiro = path.join(PASTA, nome);
    const meta = await sharp(ficheiro).metadata().catch(() => null);
    if (!meta || !(meta.exif || meta.xmp || meta.iptc)) continue;
    const gps = meta.exif?.includes(Buffer.from('GPS')) ? ' (tinha localização GPS)' : '';
    console.log(`${simular ? 'a limpar (simulação)' : 'limpa'}: ${nome}${gps}`);
    limpas++;
    if (simular) continue;
    // endireita pela orientação antes de perder o EXIF; grava num temporário e troca
    const limpa = await sharp(ficheiro).rotate()[formato]({ quality: 90 }).toBuffer();
    await fs.writeFile(`${ficheiro}.tmp`, limpa);
    await fs.rename(`${ficheiro}.tmp`, ficheiro);
  }
  console.log(`${vistas} fotos vistas, ${limpas} com metadados${simular ? ' (nada foi alterado)' : ' limpas'}.`);
})().catch((erro) => {
  console.error(erro.message);
  process.exitCode = 1;
});
