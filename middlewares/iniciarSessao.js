// novo identificador de sessão em cada login
module.exports = (req, conta) =>
  new Promise((resolve, reject) => {
    req.session.regenerate((erro) => {
      if (erro) return reject(erro);
      req.session.conta = conta;
      resolve();
    });
  });
