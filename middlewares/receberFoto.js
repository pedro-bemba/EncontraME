const multer = require('multer');

const receber = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
}).single('foto');

module.exports = (req, res, next) => {
  receber(req, res, (erro) => {
    if (erro) req.erroFoto = 'A foto deve ter no máximo 2 MB.';
    req.body ??= {};
    next();
  });
};
