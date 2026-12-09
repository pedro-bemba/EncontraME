// Fotos das pessoas: as dos casos abertos são públicas; as dos casos fechados só as vê
// a polícia e quem reportou o caso (deixam de circular quando a pessoa é encontrada).
const path = require('path');
const Pessoas = require('../../models/pessoas');

const PASTA = path.join(__dirname, '..', '..', 'assets', 'uploads', 'fotos');
// nomes gerados pela aplicação: letras, números, hífen e um ponto; nunca barras nem ".."
const NOME_VALIDO = /^[A-Za-z0-9][A-Za-z0-9_-]{0,99}\.(webp|jpg|png)$/;

exports.servir = async (req, res, next) => {
  const nome = req.params.nome;
  if (!NOME_VALIDO.test(nome)) return next();

  const foto = await Pessoas.acessoAFoto(nome);
  if (!foto) return next();
  const conta = req.session.conta;
  const permitido = foto.publica
    || conta?.tipo === 'admin'
    || (conta?.tipo === 'usuario' && conta.id === foto.usuario);
  if (!permitido) return next();

  res.set('Cache-Control', foto.publica ? 'public, max-age=3600' : 'private, no-store');
  return res.sendFile(path.join(PASTA, nome), (erro) => {
    if (!erro) return;
    if (erro.code === 'ENOENT' || erro.status === 404) return next();
    return next(erro);
  });
};
