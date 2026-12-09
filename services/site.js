// endereço público do site: SITE_URL em produção; senão o do próprio pedido
module.exports.enderecoDoSite = (req) =>
  (process.env.SITE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/+$/, '');
