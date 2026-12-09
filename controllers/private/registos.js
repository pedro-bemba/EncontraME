const Registos = require('../../models/registos');
const seguranca = require('../../services/seguranca');
const { POR_PAGINA, paginar } = require('../../services/paginacao');

const GRAVIDADES = ['critico', 'aviso', 'info'];

exports.listar = async (req, res) => {
  const gravidade = GRAVIDADES.includes(req.query.gravidade) ? req.query.gravidade : '';
  const tipo = seguranca.TIPOS[req.query.tipo] ? req.query.tipo : '';
  const { limite, minutos } = seguranca.REGRAS.falhasPorIp;

  const total = await Registos.contar({ gravidade, tipo });
  const paginacao = paginar({
    total, pagina: req.query.pagina, porPagina: POR_PAGINA, caminho: '/admin/registos', query: { gravidade, tipo }, ancora: '#registos',
  });
  const [registos, bloqueados] = await Promise.all([
    Registos.listar({ gravidade, tipo, limite: POR_PAGINA, inicio: paginacao.inicio }),
    Registos.ipsBloqueados(limite, minutos),
  ]);

  res.render('admin/registos', {
    titulo: 'Segurança', pagina: 'registos',
    registos, paginacao, bloqueados, gravidade, tipo,
    tipos: seguranca.TIPOS, regras: seguranca.REGRAS,
  });
};
