const Registos = require('../../models/registos');
const seguranca = require('../../services/seguranca');

const GRAVIDADES = ['critico', 'aviso', 'info'];

exports.listar = async (req, res) => {
  const gravidade = GRAVIDADES.includes(req.query.gravidade) ? req.query.gravidade : '';
  const tipo = seguranca.TIPOS[req.query.tipo] ? req.query.tipo : '';
  const { limite, minutos } = seguranca.REGRAS.falhasPorIp;

  const [registos, bloqueados] = await Promise.all([
    Registos.listar({ gravidade, tipo }),
    Registos.ipsBloqueados(limite, minutos),
  ]);

  res.render('admin/registos', {
    titulo: 'Segurança', pagina: 'registos',
    registos, bloqueados, gravidade, tipo,
    tipos: seguranca.TIPOS, regras: seguranca.REGRAS,
  });
};
