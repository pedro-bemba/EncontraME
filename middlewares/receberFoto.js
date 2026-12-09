const multer = require('multer');

const receber = multer({
  storage: multer.memoryStorage(),
  // além da foto, só os campos do formulário, e pequenos
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 20, fieldSize: 16 * 1024, parts: 25 },
}).single('foto');

module.exports = (req, res, next) => {
  receber(req, res, (erro) => {
    if (erro) {
      req.erroFoto = erro.code === 'LIMIT_FILE_SIZE' ? 'A foto deve ter no máximo 2 MB.' : 'Formulário inválido. Recarregue a página e tente outra vez.';
    }
    req.body ??= {};
    next();
  });
};
