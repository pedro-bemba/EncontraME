// Campos em cascata: província → município → bairro.
// Funciona em qualquer formulário com <select data-local="provincia|municipio|bairro">;
// o bairro é opcional. As listas vêm da API pública.
async function carregar(url) {
  const resposta = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!resposta.ok) throw new Error(`Falha ao carregar ${url}`);
  return resposta.json();
}

// mantém só a primeira opção ("Escolha", "Todos os municípios"...) e junta as novas
function preencher(campo, itens, semItens) {
  const primeira = campo.options[0];
  campo.replaceChildren(primeira);
  for (const { id, nome } of itens) campo.add(new Option(nome, id));
  campo.value = '';
  campo.disabled = !itens.length;
  if (!itens.length && semItens) primeira.textContent = semItens;
  else primeira.textContent = campo.dataset.vazio || primeira.textContent;
}

for (const form of document.querySelectorAll('form')) {
  const provincia = form.querySelector('select[data-local="provincia"]');
  const municipio = form.querySelector('select[data-local="municipio"]');
  const bairro = form.querySelector('select[data-local="bairro"]');
  if (!provincia || !municipio) continue;

  for (const campo of [municipio, bairro]) {
    if (campo) campo.dataset.vazio = campo.options[0].textContent;
  }

  provincia.addEventListener('change', async () => {
    if (bairro) preencher(bairro, []);
    if (!provincia.value) return preencher(municipio, []);
    try {
      preencher(municipio, await carregar(`/api/provincias/${encodeURIComponent(provincia.value)}/municipios`));
    } catch (erro) {
      console.error(erro);
      preencher(municipio, []);
    }
  });

  if (bairro) {
    municipio.addEventListener('change', async () => {
      if (!municipio.value) return preencher(bairro, []);
      try {
        preencher(bairro, await carregar(`/api/municipios/${encodeURIComponent(municipio.value)}/bairros`), 'Sem bairros registados');
      } catch (erro) {
        console.error(erro);
        preencher(bairro, []);
      }
    });
  }
}
