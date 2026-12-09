# Encontra-me

**Encontra-me** é uma plataforma web para divulgar, pesquisar e gerir casos de pessoas desaparecidas em Angola. Põe a sociedade a partilhar informações que possam ajudar a localizá-las.

A plataforma aproxima familiares, cidadãos e polícia num só lugar onde se consultam casos, se pesquisam pessoas e se acompanham os desaparecimentos.

- **Área pública:** qualquer pessoa consulta e pesquisa os casos; os utilizadores registados podem reportar um desaparecimento.
- **Área da polícia (`/admin`):** os agentes gerem os casos, mudam o seu estado e consultam os registos de segurança. Só funciona num computador.

**Objetivo principal:** usar a tecnologia para apoiar a divulgação de pessoas desaparecidas e mobilizar a sociedade.

---

## Funcionalidades

**Área pública**
- Página inicial com carrossel automático das pessoas desaparecidas, pesquisa por nome e filtro por província e município.
- Página de detalhe de cada pessoa, com o contacto de quem reportou (publicado só com o seu consentimento).
- Registo e entrada de cidadãos com o telefone, escrito em qualquer formato (`923 456 789`, `+244923456789`…).
- **Os meus casos** (`/conta`): o cidadão acompanha o estado do que reportou. Quando a pessoa aparece, indica que foi encontrada: o caso fecha e deixa de ser público, e a polícia pode reabri-lo.
- **A minha conta:** alterar o email e a palavra-passe. Ao mudar a palavra-passe, as outras sessões terminam.
- **Recuperação da palavra-passe por email:** a ligação é de uso único e vale 30 minutos. É preciso ter um email associado à conta.
- Formulário para reportar um desaparecimento, com foto (JPG, PNG ou WebP, até 2 MB) e local (província, município e bairro, em cascata). A pessoa e o seu caso são gravados na mesma transação.

**Área da polícia** (só em computador)
- Painel de casos por estado: `em andamento`, `resolvido`, `cancelado`, `falsamente reportado` e `arquivado`, com filtro por nome, província e município, e paginação (5 por página). Depois de guardar um caso, o agente volta à mesma página e aos mesmos filtros.
- Mudança de estado com observação, que fica associada ao agente responsável.
- Perfil do agente com alteração da palavra-passe.
- **Gestão de agentes** (`/admin/agentes`, só para gestores):
  - criar agentes, com uma palavra-passe temporária mostrada uma única vez, que tem de ser trocada na primeira entrada;
  - redefinir a palavra-passe de um agente;
  - desativar e reativar agentes; desativar termina logo as sessões abertas.

  Há dois papéis: **agente** (trata os casos) e **gestor** (trata os casos e gere os agentes). Fica sempre pelo menos um gestor ativo.
- Registos de auditoria e de segurança, com paginação (5 por página).

### Avisos por email

| Quando | Quem recebe | O que diz |
| --- | --- | --- |
| Um caso é registado | O cidadão (se tiver email) | Confirmação, com a ligação para "Os meus casos" |
| Um caso é registado | Os agentes ativos da província (sem nenhum, os gestores) | Nome e local da pessoa, com a ligação para o caso |
| A polícia muda o estado | O cidadão (se tiver email) | A nova situação em linguagem simples |
| A família indica que a pessoa foi encontrada | O agente que acompanhava o caso | Que o caso foi encerrado e pode ser reaberto |

Os emails nunca levam o BI, as observações internas da polícia nem o contacto de quem reportou. Saem em segundo plano: uma falha no envio fica registada na consola e não afeta a página. Mudar só a observação de um caso não envia email.

## Tecnologias

| Camada | Escolha |
| --- | --- |
| Servidor | Node.js, Express 5 |
| Vistas | EJS |
| Base de dados | MariaDB / MySQL (`mysql2`) |
| Sessões | `express-session`, guardadas na base de dados (tabela `sessoes`) |
| Uploads | `multer` (em memória) e `sharp` (fotos regravadas sem metadados, em WebP) |
| Palavras-passe | `scrypt` do módulo `crypto` do Node |

## Requisitos

- Node.js 20 ou mais recente (testado com o 24)
- MariaDB 10.6+ ou MySQL 8+
- npm

## Início rápido (desenvolvimento)

```bash
git clone <url-do-repositorio> encontra_me && cd encontra_me
npm install
npm run preparar          # cria o .env (segredos aleatórios) e diz o que falta
```

O `npm run preparar` verifica a configuração, a ligação à base, as migrações, o gestor e os dados iniciais, carrega o que faltar e indica os comandos para o resto. Numa máquina nova, normalmente falta só:

```bash
sudo mariadb < schema/encontra_me.sql                       # base e tabelas
npm run --silent preparar -- --sql-utilizador | sudo mariadb  # utilizador da base do .env
npm run preparar -- --demo                                  # verifica tudo e junta dados de demonstração
npm run dev
```

Em desenvolvimento, os emails (recuperação da palavra-passe e avisos) aparecem na consola do `npm run dev`, e não é preciso configurar SMTP. Os passos abaixo explicam cada parte em detalhe.

## Instalação

```bash
git clone <url-do-repositorio> encontra_me
cd encontra_me
npm install
cp .env.example .env
```

### 1. Configurar o `.env`

| Variável | Descrição |
| --- | --- |
| `NODE_ENV` | `development` ou `production`. Em produção o cookie de sessão só é enviado por HTTPS e os seeds de demonstração recusam-se a correr. |
| `PORT` | Porta do servidor (por omissão `3000`). |
| `DB_HOST`, `DB_PORT`, `DB_NAME` | Ligação à base de dados (`DB_NAME=encontra_me`). |
| `DB_USER`, `DB_PASSWORD` | Utilizador da base de dados com acesso à `encontra_me`. |
| `SESSION_SECRET` | **Obrigatório.** A aplicação não arranca sem ele. Use um valor longo e aleatório. |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Credenciais do primeiro administrador, usadas por `seeds/user_admin.js`. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM` | Servidor de email para a recuperação da palavra-passe e os avisos. Sem `SMTP_HOST`, em desenvolvimento os emails aparecem na consola; em produção não são enviados e fica um aviso. |
| `SITE_URL` | Endereço público do site (ex.: `https://encontra-me.ao`), usado nas pré-visualizações quando um caso é partilhado no WhatsApp ou no Facebook. |
| `TRUST_PROXY` | Só atrás de um proxy (Nginx, Cloudflare…): número de proxies à frente da aplicação, normalmente `1`. Sem isto, todos os visitantes parecem ter o IP do proxy, e os bloqueios por IP apanhariam toda a gente. |

Para gerar um `SESSION_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 2. Criar a base de dados

O script cria a base `encontra_me` e todas as tabelas, incluindo as de registos e de sessões:

```bash
sudo mariadb < schema/encontra_me.sql
```

Se a base já existir sem alguma destas tabelas, aplique só a migração correspondente:

```bash
sudo mariadb encontra_me < schema/registos.sql      # registos de auditoria e segurança
sudo mariadb encontra_me < schema/sessoes.sql       # sessões de login
sudo mariadb encontra_me < schema/agentes.sql       # papéis (agente/gestor) e estado dos agentes
sudo mariadb encontra_me < schema/recuperacoes.sql  # recuperação da palavra-passe por email
```

Se faltar alguma migração, o servidor recusa arrancar e indica os comandos a executar.

Os telefones são guardados num só formato (`+244 923 456 789`), para o login funcionar seja qual for a forma como o número é escrito. Numa base com contas criadas antes desta regra, converta-os uma vez:

```bash
node scripts/normalizar_telefones.js
```

Dê ao utilizador do `.env` acesso à base, por exemplo:

```sql
create user 'encontra_me'@'localhost' identified by 'uma-palavra-passe-forte';
grant select, insert, update, delete on encontra_me.* to 'encontra_me'@'localhost';
```

### 3. Carregar os dados iniciais

Por esta ordem:

```bash
npm run seed:localizacoes   # províncias, municípios e bairros
node seeds/user_admin.js    # primeiro gestor (usa ADMIN_EMAIL e ADMIN_PASSWORD); os outros agentes criam-se em /admin/agentes
```

`seed:localizacoes` executa, por esta ordem:

| Seed | Conteúdo |
| --- | --- |
| `seeds/provincias.js` | As 21 províncias e as capitais. |
| `seeds/municipios.js` | Os 326 municípios da Lei n.º 14/24 (divisão político-administrativa), cada um na sua província. |
| `seeds/bairros.js` | Bairros dos principais municípios urbanos (Luanda, Benguela, Lobito, Huambo, Lubango, Cabinda, Malanje e Moçâmedes). Não há uma lista oficial completa: é uma lista parcial para alargar quando for preciso. |

Os três podem ser executados mais do que uma vez sem criar duplicados.

> Os restantes dados do administrador em `seeds/user_admin.js` (BI, NIP, telefone) são de exemplo. Troque-os pelos reais antes de usar em produção.

### 4. Dados de demonstração (opcional, só em desenvolvimento)

```bash
npm run seed:demo
```

Cria 30 pessoas desaparecidas com as fotos de `assets/images/pessoas`, quem as reportou e um caso para cada uma, com estados variados e atribuídos a agentes de demonstração. Cada pessoa fica com uma província, um município dessa província e, quando o município tem bairros, um bairro desse município. Para outra quantidade:

```bash
node seeds/pessoas.js 50 && node seeds/casos.js
```

Se já tinha pessoas de demonstração criadas antes dos municípios, `node seeds/pessoas.js 0` só lhes acrescenta o município e o bairro, sem criar novas.

As contas de demonstração têm palavras-passe aleatórias que não são mostradas: servem só para preencher o site.

Para pôr o site em produção (HTTPS, serviço, cópias de segurança), siga o guia [`docs/PRODUCAO.md`](docs/PRODUCAO.md).

## Executar

```bash
npm run dev     # desenvolvimento, reinicia ao alterar .js, .json ou .ejs
npm start       # produção
```

O servidor fica em `http://localhost:3000`. A área da polícia está em `http://localhost:3000/admin`.

## Estrutura do projeto

```
encontra_me/
├── main.js              # arranque do servidor
├── app.js               # configuração do Express: vistas, sessões, rotas, erros
├── configs/             # ligação à base de dados e armazenamento das sessões
├── routes/              # rotas públicas, de autenticação, da polícia (private/) e da API (api/)
├── controllers/         # recebem o pedido e escolhem a resposta (web/, private/, api/)
├── services/            # regras de negócio, validação, palavras-passe e segurança
├── models/              # consultas SQL, uma por tabela
├── middlewares/         # sessão, permissões, upload da foto, dados do painel
├── views/
│   ├── public/          # páginas da área pública
│   ├── admin/           # páginas da área da polícia
│   └── partials/        # partes comuns às duas áreas (ícones)
├── assets/
│   ├── css/ js/ images/ # ficheiros estáticos públicos (ícones em images/favicon, logótipo em images/logo)
│   └── uploads/fotos/   # fotos enviadas (fora do Git)
├── schema/              # SQL da base de dados e migrações
├── scripts/             # utilitários (ícones, telefones, metadados das fotos, emergência do gestor)
├── seeds/               # dados iniciais e de demonstração
├── tests/               # testes de ponta a ponta (npm test)
├── deploy/              # Nginx, systemd, utilizador da base e cópias de segurança
└── docs/                # guia de produção (PRODUCAO.md)
```

O pedido segue o caminho **rota → controller → service → model**. Só `assets/css`, `assets/js` e `assets/images` são servidas como estáticas; as fotos enviadas são servidas em `/fotos`.

## Rotas

**Públicas**

| Método | Caminho | Descrição |
| --- | --- | --- |
| GET | `/` | Página inicial, pesquisa e carrossel |
| GET | `/pessoas/:id` | Detalhe de uma pessoa, com pré-visualização (Open Graph) para partilhar |
| GET | `/reportar` | Formulário de desaparecimento (exige sessão) |
| POST | `/reportar` | Grava a pessoa, a foto e o caso (exige sessão) |
| GET | `/auth` | Entrar ou criar conta |
| GET, POST | `/auth/recuperar` | Pedir a ligação de recuperação da palavra-passe |
| GET | `/auth/redefinir/:codigo` | Abrir a ligação do email (o código sai do endereço) |
| GET, POST | `/auth/redefinir` | Escolher a nova palavra-passe |
| GET | `/conta` | Os meus casos e a minha conta (exige sessão) |
| POST | `/conta/casos/:id/encontrada` | Indicar que a pessoa foi encontrada |
| POST | `/conta/email`, `/conta/senha` | Alterar o email ou a palavra-passe |
| POST | `/auth/registar`, `/auth/entrar`, `/auth/sair` | Registo, entrada e saída |

**Área da polícia** (exigem sessão de administrador, menos `/admin/entrar`)

| Método | Caminho | Descrição |
| --- | --- | --- |
| GET | `/admin/computador` | Aviso para quem abre a área da polícia num telemóvel ou tablet |
| GET, POST | `/admin/entrar` | Entrada dos agentes |
| GET | `/admin?estado=...` | Painel de casos por estado |
| POST | `/admin/casos/:id` | Muda o estado e a observação de um caso |
| GET | `/admin/perfil` | Perfil do agente |
| POST | `/admin/perfil/senha` | Altera a palavra-passe |
| GET | `/admin/registos` | Registos de auditoria e segurança |
| GET | `/admin/agentes` | Lista de agentes (só gestores) |
| GET | `/admin/agentes/novo` | Formulário de novo agente |
| POST | `/admin/agentes` | Cria o agente e mostra a palavra-passe temporária |
| POST | `/admin/agentes/:id/estado` | Desativa ou reativa um agente |
| POST | `/admin/agentes/:id/senha` | Gera uma nova palavra-passe temporária |

**API (JSON, só leitura)**

| Método | Caminho | Descrição |
| --- | --- | --- |
| GET | `/api/pessoas?q=&provincia=&municipio=&pagina=&porPagina=` | Pesquisa pública de pessoas (24 por omissão, até 50 com `porPagina`; total nos cabeçalhos `X-Total-Count`, `X-Total-Pages` e `X-Pagina`) |
| GET | `/api/pessoas/:id` | Detalhe público de uma pessoa |
| GET | `/api/provincias` | Lista das províncias |
| GET | `/api/provincias/:id/municipios` | Municípios de uma província |
| GET | `/api/municipios/:id/bairros` | Bairros de um município |

## Segurança

| Ataque | Proteção |
| --- | --- |
| Adivinhar palavras-passe (força bruta) | Bloqueio após 5 falhas por IP ou 10 por conta em 15 minutos, mais um limite de 30 tentativas por IP. Palavras-passe com `scrypt` e sal aleatório. |
| Descobrir que contas existem | O login responde com a mesma mensagem e no mesmo tempo, quer a conta exista ou não. |
| Roubo de sessão | Cookie `HttpOnly` e `SameSite=Lax`, `Secure` em produção, com o prefixo `__Host-` e um nome que não revela a tecnologia. Nova sessão em cada login e em cada mudança de palavra-passe. Sessão da polícia encerrada se o mesmo cookie aparecer noutro browser. Duração de 2 horas. |
| CSRF (outro site a enviar formulários em nome do utilizador) | Cada formulário leva um código secreto da sessão (`_csrf`). Os pedidos que alteram dados e vêm de outra origem são recusados. |
| XSS (scripts injetados) | O EJS escapa todo o texto. A Content-Security-Policy só deixa correr scripts e estilos do próprio site. |
| Clickjacking | `frame-ancestors 'none'` e `X-Frame-Options: DENY`. |
| Injeção de SQL | Todas as consultas usam parâmetros, e os nomes de colunas vêm de listas fixas. |
| Ficheiros maliciosos | As fotos são validadas pelo conteúdo (assinatura JPG/PNG/WebP) e depois regravadas com o `sharp`, com um nome aleatório. Imagens com mais de 40 milhões de píxeis (imagens-bomba) são recusadas. São servidas com `nosniff`. Limite de 2 MB e de campos no formulário. |
| Localização escondida nas fotos | Os telemóveis gravam no EXIF onde a foto foi tirada (muitas vezes a casa da família). Ao regravar, a foto perde todos os metadados (GPS, modelo do telemóvel, data). Também é endireitada, reduzida a 1200 px e convertida para WebP. Para limpar fotos antigas: `node scripts/limpar_metadados_fotos.js`. |
| Fotos de casos encerrados | Enquanto o caso está aberto, a foto é pública. Depois de fechado, só a polícia e quem reportou a podem ver. |
| Travessia de pastas | Só `css`, `js`, `images` e as fotos são públicas. Os caminhos com `..` são recusados. |
| Redirecionamento para outro site | Depois do login, o destino só pode ser uma página deste site. |
| Inundação de pedidos e spam | Limites por IP: 1200 pedidos/min no total, 120/min na API e 20 contas novas por hora. Cada conta pode fazer no máximo 20 tentativas de reporte por hora. Os pedidos grandes são recusados (50 KB nos formulários). |
| Dados da polícia em telemóveis | A área da polícia só abre num computador. Telemóveis e tablets são reconhecidos pelo browser e pelo cabeçalho `Sec-CH-UA-Mobile`, e os que se apresentam como computador (iPad, "versão para computador") pelo ecrã tátil sem rato. As tentativas ficam nos registos. |
| Palavras-passe esquecidas ou partilhadas | Os cidadãos recuperam-na com uma ligação de uso único (só o hash fica na base; vale 30 minutos; 3 pedidos por hora por conta). A resposta é a mesma quer o email exista ou não. Os agentes pedem ao gestor uma palavra-passe temporária, que têm de trocar ao entrar. Mudar ou recuperar a palavra-passe termina as outras sessões. |
| Agentes que saem do serviço | O gestor desativa a conta e as sessões abertas terminam logo. O estado da conta é verificado a cada pedido. |
| Dados pessoais em cache | Páginas com sessão, de entrada e da polícia com `Cache-Control: no-store`. |
| Fuga de informação nos erros | As páginas de erro só mostram mensagens escritas por nós. Os erros internos mostram um código de referência, e o detalhe fica na consola do servidor. |

Todos os eventos relevantes (entradas, falhas, bloqueios, sessões suspeitas, alterações de casos e de palavras-passe) ficam na tabela `registos` e aparecem em `/admin/registos`.

Ao criar um formulário `POST` novo, inclua o código CSRF:

```ejs
<input type="hidden" name="_csrf" value="<%= csrfToken() %>">
```

Nos formulários com ficheiros, ponha este campo antes do campo do ficheiro.

Os limites de pedidos ficam em memória: chegam para um servidor. Para correr vários processos, passe-os para Redis ou para a base de dados.

## Páginas de erro

Os erros 400, 403, 404, 413, 429 e 500 têm páginas próprias, com o aspeto do site:

- **Área pública:** barra de navegação e rodapé.
- **Área da polícia:** o fundo azul do login.
- **API:** responde em JSON (`{ "erro": "..." }`).

O tratamento está em `middlewares/erros.js` e as páginas em `views/erros/`.

## Testes

```bash
npm test          # mostra só as falhas
npm test -- --tudo  # mostra todas as verificações
```

As verificações de ponta a ponta estão organizadas em oito baterias:

| Bateria | O que verifica |
| --- | --- |
| Cidadão | Criar conta, entrar, reportar um desaparecimento e ver a página da pessoa |
| Polícia | Acesso, painel, casos, perfil e palavra-passe, sessões, e o bloqueio de telemóveis |
| Segurança | CSRF, cabeçalhos, pedidos enormes, XSS, injeção de SQL, travessia de pastas e páginas de erro |
| Paginação | As listas do painel e a API |
| Contas dos cidadãos | Os meus casos, fechar um caso, email, palavra-passe e recuperação por email |
| Gestão de agentes | Criar, palavra-passe temporária, redefinir, desativar e reativar |
| Fotos | Remoção do GPS e de outros metadados, tamanho, WebP, imagens-bomba e quem vê a foto de um caso fechado |
| Notificações | Emails de caso novo, mudança de estado e pessoa encontrada, e o que não podem conter |

Os testes usam a base de dados do `.env`. Criam um agente, um cidadão e casos temporários e apagam-nos sempre no fim, incluindo as tentativas falhadas que bloqueariam o IP local. Cada bateria arranca o seu próprio servidor numa porta livre. Em produção (`NODE_ENV=production`) os testes recusam-se a correr.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run preparar` | Prepara e verifica o ambiente de desenvolvimento (`-- --demo`, `-- --sql-utilizador`) |
| `npm start` | Arranca o servidor |
| `npm run dev` | Arranca com `nodemon` |
| `npm test` | Corre os testes de ponta a ponta |
| `node scripts/redefinir_gestor.js email` | Emergência: palavra-passe temporária para um gestor que perdeu a sua |
| `node scripts/limpar_metadados_fotos.js` | Remove o GPS e outros metadados das fotos já guardadas |
| `node scripts/normalizar_telefones.js` | Converte os telefones antigos para o formato `+244 923 456 789` |
| `npm run seed:localizacoes` | Carrega províncias, municípios e bairros |
| `npm run seed:demo` | Gera pessoas e casos de demonstração |

## Ícones e logótipo

Todos os ícones e o logótipo vêm de `assets/images/logo/original.png`, a imagem original em alta resolução. O script compõe-na sobre o azul do site e gera:

- o emblema das páginas (`emblema.webp`);
- o logótipo completo do rodapé (`logo.webp`);
- o favicon e os ícones de iOS e Android.

```bash
python3 scripts/gerar_icones.py   # requer Python 3 e Pillow
```

Depois aumente `v` em `views/partials/favicon.ejs` e em `assets/images/favicon/site.webmanifest`, para os browsers largarem os ícones antigos que têm em cache.

## Convenções

- Código, nomes e mensagens em português.
- Indentação de 2 espaços, UTF-8 e fim de linha LF (ver `.editorconfig`).
