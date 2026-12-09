// Guarda as sessões na base de dados (tabela "sessoes"), para que sobrevivam
// a reinícios do servidor e possam ser partilhadas entre vários processos.
const session = require('express-session');
const db = require('./database');

const UM_DIA = 24 * 60 * 60 * 1000;

// a expiração é guardada em milissegundos, para não depender do fuso horário da base
const expiracao = (sessao) => {
  const data = sessao?.cookie?.expires;
  return data ? new Date(data).getTime() : Date.now() + UM_DIA;
};

// liga uma promessa ao callback que o express-session espera
const responder = (promessa, callback = () => {}) =>
  promessa.then((valor) => callback(null, valor), (erro) => callback(erro));

class LojaDeSessoes extends session.Store {
  constructor({ limpezaMinutos = 15 } = {}) {
    super();
    // apaga as sessões expiradas de tempos a tempos, sem impedir o processo de terminar
    const temporizador = setInterval(() => {
      this.limpar().catch((erro) => console.error('Falha ao limpar sessões expiradas:', erro.message));
    }, limpezaMinutos * 60 * 1000);
    temporizador.unref();
  }

  get(id, callback) {
    responder(
      db.query('select dados from sessoes where id = ? and expira > ?', [id, Date.now()])
        .then(([[linha]]) => (linha ? JSON.parse(linha.dados) : null)),
      callback
    );
  }

  set(id, sessao, callback) {
    responder(
      db.query(
        `insert into sessoes (id, dados, expira) values (?, ?, ?)
         on duplicate key update dados = values(dados), expira = values(expira)`,
        [id, JSON.stringify(sessao), expiracao(sessao)]
      ),
      callback
    );
  }

  // com resave: false, o express-session só renova a validade
  touch(id, sessao, callback) {
    responder(db.query('update sessoes set expira = ? where id = ?', [expiracao(sessao), id]), callback);
  }

  destroy(id, callback) {
    responder(db.query('delete from sessoes where id = ?', [id]), callback);
  }

  limpar() {
    return db.query('delete from sessoes where expira <= ?', [Date.now()]);
  }
}

// termina todas as sessões de uma conta (ex.: agente desativado, palavra-passe redefinida);
// "exceto" mantém a sessão atual de quem fez a alteração
async function terminarSessoesDe(tipo, id, exceto = null) {
  const [resultado] = await db.query(
    `delete from sessoes
     where json_value(dados, '$.conta.tipo') = ? and json_value(dados, '$.conta.id') = ? and id <> ?`,
    [tipo, String(id), exceto || '']
  );
  return resultado.affectedRows;
}

module.exports = LojaDeSessoes;
module.exports.terminarSessoesDe = terminarSessoesDe;
