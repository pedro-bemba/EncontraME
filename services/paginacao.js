// Paginação: lê o número da página e prepara as ligações para a vista (views/partials/paginacao.ejs).

// itens por página em todas as listas (página inicial, painel, registos e API por omissão)
const POR_PAGINA = 5;

// ?pagina= inválido ou em falta conta como a primeira
function lerPagina(valor) {
  const n = Number.parseInt(String(valor ?? ''), 10);
  return Number.isInteger(n) && n > 0 ? Math.min(n, 1e6) : 1;
}

// query: os parâmetros atuais (filtros), que as ligações mantêm; ancora: ex. '#casos'
function paginar({ total, pagina, porPagina, caminho, query = {}, ancora = '' }) {
  const totalPaginas = Math.max(1, Math.ceil(total / porPagina));
  const atual = Math.min(lerPagina(pagina), totalPaginas);

  const url = (p) => {
    const parametros = new URLSearchParams();
    for (const [chave, valor] of Object.entries(query)) {
      if (chave !== 'pagina' && typeof valor === 'string' && valor !== '') parametros.set(chave, valor);
    }
    if (p > 1) parametros.set('pagina', String(p));
    const texto = parametros.toString();
    return `${caminho}${texto ? `?${texto}` : ''}${ancora}`;
  };

  // 1 … 4 5 6 … 20: a primeira, a última e as vizinhas da atual
  const numeros = [];
  for (let p = 1; p <= totalPaginas; p++) {
    if (p === 1 || p === totalPaginas || Math.abs(p - atual) <= 1) {
      numeros.push({ numero: p, url: url(p), atual: p === atual });
    } else if (!numeros.at(-1)?.reticencias) {
      numeros.push({ reticencias: true });
    }
  }

  const inicio = (atual - 1) * porPagina;
  return {
    atual, totalPaginas, total, porPagina, inicio,
    de: total ? inicio + 1 : 0,
    ate: Math.min(total, inicio + porPagina),
    anterior: atual > 1 ? url(atual - 1) : null,
    seguinte: atual < totalPaginas ? url(atual + 1) : null,
    numeros,
  };
}

module.exports = { POR_PAGINA, lerPagina, paginar };
