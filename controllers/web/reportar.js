const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const pessoas = require('../../services/pessoas');
const localizacoes = require('../../services/localizacoes');
const { ErroDeValidacao } = require('../../services/erros');
const fotos = require('../../services/fotos');
const notificacoes = require('../../services/notificacoes');
const { enderecoDoSite } = require('../../services/site');

const pasta = path.join(__dirname, '..', '..', 'assets', 'uploads', 'fotos');

async function mostrar(res, { erro = null, dados = {}, status = 200 } = {}) {
  const [provincias, { municipios, bairros }] = await Promise.all([
    localizacoes.provincias(),
    localizacoes.opcoes(dados),
  ]);
  res.status(status).render('public/reportar', {
    titulo: 'Registar desaparecimento', erro, dados, provincias, municipios, bairros,
  });
}

exports.formulario = (req, res) => mostrar(res);

exports.guardar = async (req, res) => {
  let destino;
  try {
    if (req.erroFoto) throw new ErroDeValidacao(req.erroFoto);
    if (!req.file) throw new ErroDeValidacao('Escolha uma foto JPG, PNG ou WebP.');
    if (!['familia', 'encarregado', 'outro'].includes(req.body.relacao)) {
      throw new ErroDeValidacao('Escolha a sua relação com a pessoa.');
    }

    if (req.body.consentimento !== 'sim') {
      throw new ErroDeValidacao('É necessário autorizar a publicação do seu contacto.');
    }

    // sem metadados (localização GPS incluída), endireitada, reduzida e em WebP
    const imagem = await fotos.preparar(req.file.buffer);
    const foto = `${randomUUID()}.webp`;
    await fs.mkdir(pasta, { recursive: true });
    destino = path.join(pasta, foto);
    await fs.writeFile(destino, imagem);

    const { nome, sobrenome, bi, aniversario, descricao, relacao, provincia, municipio, bairro } = req.body;
    const id = await pessoas.reportar(
      { nome, sobrenome, bi, aniversario, descricao, relacao, provincia, municipio, bairro, foto },
      req.session.conta.id
    );
    notificacoes.casoNovo(id, enderecoDoSite(req));
    res.redirect(`/pessoas/${id}`);
  } catch (erro) {
    if (destino) await fs.rm(destino, { force: true });
    const mensagem = erro.code === 'ER_DUP_ENTRY' ? 'Já existe um registo com este BI.'
      : erro.status === 400 ? erro.message : null;
    if (!mensagem) throw erro;
    await mostrar(res, { erro: mensagem, dados: req.body, status: 400 });
  }
};
