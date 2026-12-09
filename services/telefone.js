// Os telefones são guardados num só formato, para o login funcionar seja qual for a forma
// como o número é escrito: "+244 923 456 789" para Angola, "+<indicativo><número>" para o estrangeiro.
function normalizar(valor) {
  const texto = String(valor ?? '').trim();
  const internacional = texto.startsWith('+') || texto.startsWith('00');
  let digitos = texto.replace(/\D/g, '');
  if (texto.startsWith('00')) digitos = digitos.slice(2);
  // 9 dígitos sem indicativo: número angolano
  if (!internacional && digitos.length === 9) digitos = `244${digitos}`;

  if (digitos.startsWith('244') && (internacional || digitos.length === 12)) {
    const n = digitos.slice(3);
    if (!/^[29]\d{8}$/.test(n)) return null;
    return `+244 ${n.slice(0, 3)} ${n.slice(3, 6)} ${n.slice(6)}`;
  }
  return internacional && /^\d{8,15}$/.test(digitos) ? `+${digitos}` : null;
}

module.exports = { normalizar };
