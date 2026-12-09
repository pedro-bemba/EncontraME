// Pede confirmação antes de enviar formulários com data-confirmar (ex.: desativar um agente).
document.addEventListener('submit', (evento) => {
  const mensagem = evento.target.dataset?.confirmar;
  if (mensagem && !window.confirm(mensagem)) evento.preventDefault();
});
