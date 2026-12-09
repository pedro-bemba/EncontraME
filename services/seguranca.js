// Registos de auditoria e respostas automáticas a sinais de quebra de segurança.
const Registos = require('../models/registos');

const REGRAS = {
  // tentativas de login falhadas
  falhasPorIp: { limite: 5, minutos: 15 },
  falhasPorConta: { limite: 10, minutos: 15 },
  // palavra-passe atual errada na página de perfil (sessão possivelmente roubada)
  senhaErradaNoPerfil: { limite: 3, minutos: 15 },
  // muitas mudanças de estado em pouco tempo (conta possivelmente comprometida)
  alteracoesEmMassa: { limite: 30, minutos: 10 },
};

const TIPOS = {
  login: 'Entrada na área da polícia',
  login_falhou: 'Login falhado',
  login_recusado: 'Login recusado (bloqueado)',
  bloqueio_automatico: 'Bloqueio automático',
  sessao_terminada: 'Sessão terminada',
  sessao_suspeita: 'Sessão suspeita encerrada',
  acesso_negado: 'Acesso negado à área da polícia',
  caso_atualizado: 'Caso atualizado',
  alteracoes_em_massa: 'Alterações em massa',
  senha_alterada: 'Palavra-passe alterada',
  senha_errada_perfil: 'Palavra-passe errada no perfil',
  acesso_movel: 'Acesso recusado (telemóvel ou tablet)',
  login_desativado: 'Entrada recusada (conta desativada)',
  agente_criado: 'Agente criado',
  agente_desativado: 'Agente desativado',
  agente_ativado: 'Agente reativado',
  senha_redefinida: 'Palavra-passe redefinida pelo gestor',
  caso_encerrado_familia: 'Caso encerrado por quem reportou',
  conta_alterada: 'Conta de cidadão alterada',
  recuperacao_pedida: 'Recuperação de palavra-passe pedida',
  recuperacao_concluida: 'Palavra-passe recuperada',
};

const ipDe = (req) => req.ip || req.socket?.remoteAddress || null;

// um registo que falha não deve derrubar o pedido, mas tem de ficar visível na consola
async function registar(req, dados) {
  try {
    await Registos.criar({ ip: req ? ipDe(req) : null, ...dados });
  } catch (erro) {
    console.error('Falha ao gravar registo de segurança:', erro.message, dados);
  }
}

const recentes = (tipo, campo, valor, { minutos }) => Registos.contarRecentes(tipo, campo, valor, minutos);

// devolve uma mensagem se este IP ou esta conta estiver bloqueado(a)
async function bloqueioDeLogin(req, alvo) {
  const [porIp, porConta] = await Promise.all([
    recentes('login_falhou', 'ip', ipDe(req), REGRAS.falhasPorIp),
    alvo ? recentes('login_falhou', 'alvo', alvo, REGRAS.falhasPorConta) : 0,
  ]);
  if (porIp < REGRAS.falhasPorIp.limite && porConta < REGRAS.falhasPorConta.limite) return null;

  await registar(req, { tipo: 'login_recusado', gravidade: 'aviso', alvo });
  return `Demasiadas tentativas falhadas. Por segurança, o acesso foi bloqueado durante ${REGRAS.falhasPorIp.minutos} minutos.`;
}

async function loginFalhou(req, area, alvo) {
  await registar(req, { tipo: 'login_falhou', gravidade: 'aviso', alvo, detalhe: `Área: ${area}` });

  const ip = ipDe(req);
  const [porIp, porConta] = await Promise.all([
    recentes('login_falhou', 'ip', ip, REGRAS.falhasPorIp),
    alvo ? recentes('login_falhou', 'alvo', alvo, REGRAS.falhasPorConta) : 0,
  ]);
  // regista o bloqueio só no momento em que o limite é atingido, para não repetir
  if (porIp === REGRAS.falhasPorIp.limite) {
    await registar(req, {
      tipo: 'bloqueio_automatico', gravidade: 'critico', alvo,
      detalhe: `IP bloqueado: ${porIp} tentativas falhadas em ${REGRAS.falhasPorIp.minutos} min (${area}).`,
    });
  }
  if (porConta === REGRAS.falhasPorConta.limite) {
    await registar(req, {
      tipo: 'bloqueio_automatico', gravidade: 'critico', alvo,
      detalhe: `Conta bloqueada: ${porConta} tentativas falhadas em ${REGRAS.falhasPorConta.minutos} min, possivelmente de vários IPs (${area}).`,
    });
  }
}

// guarda a "impressão" da sessão no login, para detetar roubo de sessão depois
function marcarSessao(req) {
  req.session.agenteDoBrowser = req.get('user-agent') || '';
  req.session.ipDeEntrada = ipDe(req);
}

// true se a sessão parece ter sido usada a partir de outro browser
async function sessaoSuspeita(req) {
  const esperado = req.session.agenteDoBrowser;
  if (esperado === undefined || esperado === (req.get('user-agent') || '')) return false;
  await registar(req, {
    tipo: 'sessao_suspeita', gravidade: 'critico', admin: req.session.conta.id,
    detalhe: `Browser diferente do usado no login (IP de entrada: ${req.session.ipDeEntrada}). Sessão encerrada.`,
  });
  return true;
}

// true se a conta fez demasiadas alterações e a sessão deve ser encerrada
async function avaliarAlteracoes(req, adminId) {
  const total = await recentes('caso_atualizado', 'admin', adminId, REGRAS.alteracoesEmMassa);
  if (total < REGRAS.alteracoesEmMassa.limite) return false;
  await registar(req, {
    tipo: 'alteracoes_em_massa', gravidade: 'critico', admin: adminId,
    detalhe: `${total} casos alterados em ${REGRAS.alteracoesEmMassa.minutos} min. Sessão encerrada por precaução.`,
  });
  return true;
}

// true se houve demasiadas palavras-passe erradas e a sessão deve ser encerrada
async function senhaErradaNoPerfil(req, adminId) {
  await registar(req, { tipo: 'senha_errada_perfil', gravidade: 'aviso', admin: adminId });
  const total = await recentes('senha_errada_perfil', 'admin', adminId, REGRAS.senhaErradaNoPerfil);
  if (total < REGRAS.senhaErradaNoPerfil.limite) return false;
  await registar(req, {
    tipo: 'sessao_suspeita', gravidade: 'critico', admin: adminId,
    detalhe: `${total} palavras-passe erradas ao tentar alterar a senha. Sessão encerrada.`,
  });
  return true;
}

module.exports = {
  REGRAS, TIPOS, registar, bloqueioDeLogin, loginFalhou,
  marcarSessao, sessaoSuspeita, avaliarAlteracoes, senhaErradaNoPerfil,
};
