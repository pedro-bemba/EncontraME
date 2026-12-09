// Cabeçalhos de segurança em todas as respostas.
const producao = process.env.NODE_ENV === 'production';

// só recursos do próprio site: bloqueia scripts injetados (XSS), iframes de outros sites
// (clickjacking) e formulários que enviem dados para fora
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(producao ? ['upgrade-insecure-requests'] : []),
].join('; ');

module.exports = (req, res, next) => {
  res.set({
    'Content-Security-Policy': CSP,
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Resource-Policy': 'same-origin',
  });
  if (producao) res.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  next();
};

// páginas com dados pessoais não ficam guardadas no browser (computadores partilhados)
module.exports.semCache = (req, res, next) => {
  if (req.session?.conta || /^\/(admin|auth|reportar)\b/.test(req.path)) {
    res.set('Cache-Control', 'no-store');
  }
  next();
};
