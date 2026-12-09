// Avisos por email. Nunca incluem o BI, as observações internas da polícia nem o contacto de
// quem reportou: só o necessário para a pessoa abrir o site e ver o resto com a sua sessão.
const Casos = require('../models/casos');
const Administradores = require('../models/administradores');
const correio = require('./correio');
const situacao = require('./situacao');

const nomeDe = (c) => `${c.nome} ${c.sobrenome}`;
const localDe = (c) => [c.municipio_nome, c.provincia_nome].filter(Boolean).join(', ');
const RODAPE = ['', '—', 'Encontra-me · pessoas desaparecidas em Angola', 'Este é um aviso automático: não responda a este email.'];

// as notificações nunca devem fazer falhar o pedido que as originou
const seguro = (fn) => async (...args) => {
  try {
    await fn(...args);
  } catch (erro) {
    console.error('[notificações]', erro.message);
  }
};

// quando um cidadão regista um caso: confirmação para ele e aviso aos agentes da província
const casoNovo = seguro(async (pessoaId, site) => {
  const caso = await Casos.paraNotificar(await Casos.daPessoa(pessoaId));
  if (!caso) return;

  if (caso.cidadao_email) {
    correio.enviarEmSegundoPlano({
      para: caso.cidadao_email,
      assunto: `Registámos o desaparecimento de ${nomeDe(caso)}`,
      texto: [
        `Olá, ${caso.cidadao_nome}.`, '',
        `O desaparecimento de ${nomeDe(caso)} (${localDe(caso)}) ficou registado e já aparece no site.`,
        'Os agentes da polícia da província foram avisados.', '',
        `Acompanhe o caso em: ${site}/conta`,
        'Comunique também o desaparecimento à esquadra mais próxima, se ainda não o fez.',
        ...RODAPE,
      ].join('\n'),
    });
  }

  const pesquisa = new URLSearchParams({ estado: 'em andamento', q: nomeDe(caso) });
  for (const agente of await Administradores.aAvisarDeCasoNovo(caso.provincia)) {
    correio.enviarEmSegundoPlano({
      para: agente.email,
      assunto: `Novo caso: ${nomeDe(caso)} (${caso.provincia_nome})`,
      texto: [
        `Olá, ${agente.nome}.`, '',
        `Foi registado um novo desaparecimento: ${nomeDe(caso)}, em ${localDe(caso)}.`,
        'O caso ainda não tem agente atribuído.', '',
        `Abra-o na área da polícia (num computador): ${site}/admin?${pesquisa}`,
        ...RODAPE,
      ].join('\n'),
    });
  }
});

// quando a polícia muda o estado: aviso a quem reportou (sem as observações internas)
const estadoMudou = seguro(async (casoId, estadoAntes, site) => {
  const caso = await Casos.paraNotificar(casoId);
  if (!caso || !caso.cidadao_email || caso.estado === estadoAntes) return;
  const [rotulo, explicacao] = situacao(caso.estado, caso.com_agente);
  correio.enviarEmSegundoPlano({
    para: caso.cidadao_email,
    assunto: `Atualização do caso de ${nomeDe(caso)}: ${rotulo}`,
    texto: [
      `Olá, ${caso.cidadao_nome}.`, '',
      `O caso de ${nomeDe(caso)} foi atualizado pela polícia.`,
      `Situação: ${rotulo}. ${explicacao}`, '',
      `Veja os seus casos em: ${site}/conta`,
      ...RODAPE,
    ].join('\n'),
  });
});

// quando a família indica que a pessoa foi encontrada: aviso ao agente que acompanhava o caso
const encontradaPelaFamilia = seguro(async (casoId, site) => {
  const caso = await Casos.paraNotificar(casoId);
  if (!caso?.agente_email || !caso.agente_ativo) return;
  correio.enviarEmSegundoPlano({
    para: caso.agente_email,
    assunto: `Pessoa encontrada: ${nomeDe(caso)} (caso #${caso.id})`,
    texto: [
      `Olá, ${caso.agente_nome}.`, '',
      `Quem reportou o caso #${caso.id} indicou que ${nomeDe(caso)} foi encontrado(a).`,
      'O caso foi encerrado e deixou de ser público. Se for preciso, pode reabri-lo na área da polícia.', '',
      `${site}/admin?estado=resolvido&q=${encodeURIComponent(nomeDe(caso))}`,
      ...RODAPE,
    ].join('\n'),
  });
});

module.exports = { casoNovo, estadoMudou, encontradaPelaFamilia };
