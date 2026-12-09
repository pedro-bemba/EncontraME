// Como o cidadão vê o estado de um caso, sem a linguagem interna da polícia.
const SITUACAO = {
  'em andamento': (comAgente) => (comAgente
    ? ['Em investigação', 'A polícia está a acompanhar o caso.']
    : ['Registado', 'O caso é público e aguarda um agente.']),
  resolvido: () => ['Pessoa encontrada', 'O caso está encerrado e deixou de ser público.'],
  cancelado: () => ['Cancelado', 'O caso foi cancelado e deixou de ser público.'],
  'falsamente reportado': () => ['Encerrado pela polícia', 'A polícia encerrou o caso. Contacte a esquadra se tiver dúvidas.'],
  arquivado: () => ['Arquivado', 'Sem novas pistas por agora. A polícia pode reabri-lo.'],
};

// devolve [rótulo, explicação]
module.exports = (estado, comAgente) => (SITUACAO[estado] || SITUACAO.arquivado)(comAgente);
