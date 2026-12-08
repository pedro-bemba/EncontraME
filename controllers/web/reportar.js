const path = require('path');
const fs = require('fs/promises');
const { randomUUID } = require('crypto');
const pessoas = require('../../services/pessoas');
const localizacoes = require('../../services/localizacoes');
const { ErroDeValidacao } = require('../../services/erros');

const pasta = path.join(__dirname, '..', '..', 'assets', 'uploads', 'fotos');

// confere o conteúdo do ficheiro, não apenas o nome
function extensao(buffer) {
  if (buffer.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return 'jpg';
  if (buffer.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  return null;
}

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
    const ext = req.file && extensao(req.file.buffer);
    if (!ext) throw new ErroDeValidacao('Escolha uma foto JPG ou PNG.');
    if (!['familia', 'encarregado', 'outro'].includes(req.body.relacao)) {
      throw new ErroDeValidacao('Escolha a sua relação com a pessoa.');
    }
    if (!(new Date(req.body.aniversario) <= new Date())) {
      throw new ErroDeValidacao('Data de nascimento inválida.');
    }

    if (req.body.consentimento !== 'sim') {
      throw new ErroDeValidacao('É necessário autorizar a publicação do seu contacto.');
    }

    const foto = `${randomUUID()}.${ext}`;
    await fs.mkdir(pasta, { recursive: true });
    destino = path.join(pasta, foto);
    await fs.writeFile(destino, req.file.buffer);

    const { nome, sobrenome, bi, aniversario, descricao, relacao, provincia, municipio, bairro } = req.body;
    const id = await pessoas.reportar(
      { nome, sobrenome, bi, aniversario, descricao, relacao, provincia, municipio, bairro, foto },
      req.session.conta.id
    );
    res.redirect(`/pessoas/${id}`);
  } catch (erro) {
    if (destino) await fs.rm(destino, { force: true });
    const mensagem = erro.code === 'ER_DUP_ENTRY' ? 'Já existe um registo com este BI.'
      : erro.status === 400 ? erro.message : null;
    if (!mensagem) throw erro;
    await mostrar(res, { erro: mensagem, dados: req.body, status: 400 });
  }
};
