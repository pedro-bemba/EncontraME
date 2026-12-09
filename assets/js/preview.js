const campo = document.querySelector('input[name="foto"]');
const preview = document.getElementById('preview');

campo.addEventListener('change', () => {
  const ficheiro = campo.files[0];
  campo.setCustomValidity('');
  URL.revokeObjectURL(preview.src);
  preview.hidden = true;
  if (!ficheiro) return;

  if (!['image/jpeg', 'image/png', 'image/webp'].includes(ficheiro.type) || ficheiro.size > 2 * 1024 * 1024) {
    campo.setCustomValidity('Escolha uma foto JPG, PNG ou WebP até 2 MB.');
    campo.reportValidity();
    return;
  }
  preview.src = URL.createObjectURL(ficheiro);
  preview.hidden = false;
});
