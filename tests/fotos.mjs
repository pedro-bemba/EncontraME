// Fotos: sem metadados (GPS), reduzidas, em WebP; imagens-bomba recusadas; acesso conforme o caso.
import { createRequire } from 'node:module';
import { cliente, alerta } from './apoio/http.mjs';

const require = createRequire(import.meta.url);
const sharp = require('sharp');
export const titulo = 'Fotos';

export default async function ({ B, dados, ok }) {
  // uma "foto de telemóvel" grande, com localização GPS e modelo da câmara no EXIF
  const comGps = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#7a5c3c' } })
    .jpeg({ quality: 60 })
    .withExif({
      IFD0: { Make: 'TelemovelE2E', Model: 'Modelo Secreto' },
      IFD3: { GPSLatitudeRef: 'S', GPSLatitude: '8/1 50/1 0/1', GPSLongitudeRef: 'E', GPSLongitude: '13/1 14/1 0/1' },
    })
    .toBuffer();
  const antes = await sharp(comGps).metadata();
  ok('a foto de teste tem mesmo EXIF com o modelo do telemóvel e o GPS', Boolean(antes.exif) && antes.exif.includes(Buffer.from('TelemovelE2E')) && antes.exif.length > 150);

  const c = cliente(B);
  await c.pedir('/auth');
  let r = await c.pedir('/auth/registar', { method: 'POST', form: {
    nome_completo: 'Fotos E2E', telefone: '999 000 444', senha: 'senha-fotos-1', aniversario: '1990-01-01', provincia: String(dados.luanda),
  } });
  const reportar = async (foto, nome = 'foto.jpg', tipo = 'image/jpeg') => {
    await c.pedir('/reportar');
    return c.pedir('/reportar', { method: 'POST', multipart: {
      nome: 'Com Foto', sobrenome: 'E2E Fotos', aniversario: '2001-01-01', provincia: String(dados.luanda),
      relacao: 'familia', consentimento: 'sim', foto: new File([foto], nome, { type: tipo }),
    } });
  };

  r = await reportar(comGps);
  ok('reporte com a foto do telemóvel', r.status === 302 && /^\/pessoas\/\d+$/.test(r.local || ''), `${r.status} ${alerta(r.html) || r.local}`);
  const pagina = r.local;
  r = await c.pedir(pagina);
  const endereco = (r.html.match(/src="(\/fotos\/[^"]+)"/) || [])[1];
  ok('guardada em WebP com nome aleatório', /^\/fotos\/[0-9a-f-]{36}\.webp$/.test(endereco || ''), endereco);
  const resposta = await fetch(B + endereco);
  const guardada = Buffer.from(await resposta.arrayBuffer());
  const depois = await sharp(guardada).metadata();
  ok('sem EXIF: a localização GPS e o modelo do telemóvel desapareceram', !depois.exif && !guardada.includes(Buffer.from('TelemovelE2E')) && !guardada.includes(Buffer.from('GPS')));
  ok('reduzida para no máximo 1200 px', Math.max(depois.width, depois.height) === 1200, `${depois.width}×${depois.height}`);
  ok(`mais leve que o original (${Math.round(comGps.length / 1024)} KB → ${Math.round(guardada.length / 1024)} KB)`, guardada.length < comGps.length);
  ok('foto de caso aberto é pública, com cache', resposta.status === 200 && /public/.test(resposta.headers.get('cache-control') || ''));

  // WebP aceite; ficheiros falsos e imagens-bomba recusados
  const webp = await sharp({ create: { width: 300, height: 300, channels: 3, background: '#335577' } }).webp().toBuffer();
  r = await reportar(webp, 'foto.webp', 'image/webp'); ok('foto em WebP aceite', r.status === 302);
  r = await reportar(Buffer.from('GIF89a isto não é uma foto válida'), 'foto.gif', 'image/gif');
  ok('GIF recusado', r.status === 400 && /JPG, PNG ou WebP/.test(r.html));
  const falso = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(2000, 7)]);
  r = await reportar(falso); ok('ficheiro que só começa como JPEG é recusado', r.status === 400 && /Não foi possível ler esta foto/.test(r.html));
  const bomba = await sharp(Buffer.alloc(7000 * 7000), { raw: { width: 7000, height: 7000, channels: 1 } }).png({ compressionLevel: 9 }).toBuffer();
  r = await reportar(bomba, 'bomba.png', 'image/png');
  ok(`imagem-bomba recusada (${Math.round(bomba.length / 1024)} KB, 49 milhões de píxeis)`, r.status === 400 && /Não foi possível ler esta foto/.test(r.html), `${r.status}`);

  // quem vê a foto depois de o caso fechar
  const id = pagina.split('/').pop();
  await c.pedir('/conta');
  await c.pedir(`/conta/casos/${id}/encontrada`, { method: 'POST' });
  r = await fetch(B + endereco, { redirect: 'manual' });
  ok('caso fechado: a foto deixa de ser pública (404)', r.status === 404);
  r = await c.pedir(endereco); ok('…quem reportou continua a vê-la', r.status === 200);
  ok('…sem ficar em cache', /no-store/.test(r.h.get('cache-control') || ''));
  const policia = cliente(B);
  await policia.pedir('/admin/entrar');
  await policia.pedir('/admin/entrar', { method: 'POST', form: { email: dados.email, senha: dados.senha } });
  r = await policia.pedir(endereco); ok('…e a polícia também', r.status === 200);
  const outro = cliente(B);
  await outro.pedir('/auth');
  await outro.pedir('/auth/registar', { method: 'POST', form: {
    nome_completo: 'Outro Fotos E2E', telefone: '999 000 111', senha: 'senha-outro-1', aniversario: '1990-01-01', provincia: String(dados.luanda),
  } });
  r = await outro.pedir(endereco); ok('…mas outro cidadão não (404)', r.status === 404);

  for (const caminho of ['/fotos/..%2F..%2F.env', '/fotos/.env', '/fotos/nao-existe.webp', '/fotos/x.svg']) {
    r = await fetch(B + caminho, { redirect: 'manual' });
    ok(`${caminho} → 404`, r.status === 404, `${r.status}`);
  }
}
