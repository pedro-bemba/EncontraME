// A área da polícia só funciona num computador. O servidor já recusa telemóveis e tablets;
// isto apanha os que se apresentam como computador (iPad, "versão para computador" no telemóvel):
// ecrã tátil sem rato nem trackpad. O tamanho do ecrã não conta, porque portáteis com o zoom
// do Windows a 150% parecem ecrãs pequenos.
(() => {
  if (location.pathname === '/admin/computador') return;
  const soToque = navigator.maxTouchPoints > 0 && !matchMedia('(any-pointer: fine)').matches;
  if (soToque) location.replace('/admin/computador');
})();
