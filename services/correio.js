// Envio de emails. Com SMTP_HOST no .env, usa esse servidor; sem ele, em desenvolvimento
// o email aparece na consola (para testar), e em produção não é enviado e fica um aviso.
const nodemailer = require('nodemailer');

const producao = process.env.NODE_ENV === 'production';
let transporte = null;

if (process.env.SMTP_HOST) {
  transporte = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD } : undefined,
  });
}

async function enviar({ para, assunto, texto }) {
  if (transporte) {
    await transporte.sendMail({ from: process.env.SMTP_FROM || process.env.SMTP_USER, to: para, subject: assunto, text: texto });
    return true;
  }
  if (producao) {
    // não se escreve o conteúdo: em produção pode ter ligações privadas
    console.warn(`[correio] SMTP_HOST não configurado: email "${assunto}" não enviado.`);
    return false;
  }
  console.log(`[correio] Para: ${para}\n[correio] Assunto: ${assunto}\n${texto.replace(/^/gm, '[correio] ')}`);
  return true;
}

// para avisos: não atrasa a resposta e uma falha no envio não afeta o pedido
function enviarEmSegundoPlano(mensagem) {
  setImmediate(() => {
    enviar(mensagem).catch((erro) => console.error(`[correio] falha ao enviar "${mensagem.assunto}":`, erro.message));
  });
}

module.exports = { enviar, enviarEmSegundoPlano };
