const pessoas = require('../../services/pessoas');
const localizacoes = require('../../services/localizacoes');
const casos = require('../../services/casos');

exports.inicio = async (req, res) => {
  const filtros = {
    q: String(req.query.q || ''),
    provincia: String(req.query.provincia || ''),
    municipio: String(req.query.municipio || ''),
  };
  const [{ itens: lista }, provincias, { municipios }, totais] = await Promise.all([
    // a página inicial mostra os casos mais recentes em carrossel, sem paginação
    pessoas.pesquisar(filtros, { porPagina: 24 }),
    localizacoes.provincias(),
    localizacoes.opcoes({ provincia: filtros.provincia }),
    casos.contar(),
  ]);
  res.render('public/index', {
    titulo: 'Encontra-me',
    ...filtros,
    pessoas: lista,
    provincias,
    municipios,
    totais,
  });
};

// endereço público do site: SITE_URL em produção; senão o do próprio pedido
const enderecoDoSite = (req) => (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');

exports.detalhe = async (req, res, next) => {
  const pessoa = await pessoas.detalhe(req.params.id);
  if (!pessoa) return next();
  const nome = `${pessoa.nome} ${pessoa.sobrenome}`;
  const local = [pessoa.municipio_nome, pessoa.provincia_nome].filter(Boolean).join(', ');
  const site = enderecoDoSite(req);
  res.render('public/pessoa', {
    titulo: `${nome} · Encontra-me`,
    // o que aparece quando a ligação é partilhada: sem contactos nem dados privados
    partilha: {
      titulo: `Desaparecido(a): ${nome}`,
      descricao: `${nome}, ${pessoa.idade} anos, desaparecido(a) em ${local}. Viu esta pessoa? Partilhe e veja como ajudar.`,
      url: `${site}/pessoas/${pessoa.id}`,
      imagem: `${site}/fotos/${encodeURIComponent(pessoa.foto)}`,
    },
    pessoa,
    contacto: await pessoas.contacto(req.params.id),
  });
};
