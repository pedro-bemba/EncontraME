# Encontra-me

**Encontra-me** é uma plataforma web para divulgar, pesquisar e gerir casos de pessoas desaparecidas em Angola. Põe a sociedade a partilhar informações que possam ajudar a localizá-las.

A plataforma aproxima familiares, cidadãos e polícia num só lugar onde se consultam casos, se pesquisam pessoas e se acompanham os desaparecimentos.

- **Área pública:** qualquer pessoa consulta e pesquisa os casos; os utilizadores registados podem reportar um desaparecimento.
- **Área da polícia (`/admin`):** os agentes gerem os casos, mudam o seu estado e consultam os registos de segurança.

**Objetivo principal:** usar a tecnologia para apoiar a divulgação de pessoas desaparecidas e mobilizar a sociedade.

---

## Funcionalidades

**Área pública**
- Página inicial com carrossel automático das pessoas desaparecidas, pesquisa por nome e filtro por província e município.
- Página de detalhe de cada pessoa, com o contacto de quem reportou (publicado só com o seu consentimento).
- Registo e entrada de cidadãos com o telefone, escrito em qualquer formato (`923 456 789`, `+244923456789`…).
- Formulário para reportar um desaparecimento, com foto (JPG ou PNG, até 2 MB) e local (província, município e bairro, em cascata). A pessoa e o seu caso são gravados na mesma transação.

**Área da polícia**
- Painel de casos por estado: `em andamento`, `resolvido`, `cancelado`, `falsamente reportado` e `arquivado`, com filtro por nome, província e município.
- Mudança de estado com observação, que fica associada ao agente responsável.
- Perfil do agente com alteração da palavra-passe.
- Registos de auditoria e de segurança.

## Tecnologias

| Camada | Escolha |
| --- | --- |
| Servidor | Node.js, Express 5 |
| Vistas | EJS |
| Base de dados | MariaDB / MySQL (`mysql2`) |
| Sessões | `express-session`, guardadas na base de dados (tabela `sessoes`) |
| Uploads | `multer` (em memória, gravados depois de validados) |
| Palavras-passe | `scrypt` do módulo `crypto` do Node |

## Requisitos

- Node.js 20 ou mais recente (testado com o 24)
- MariaDB 10.6+ ou MySQL 8+
- npm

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
sudo mariadb encontra_me < schema/registos.sql   # registos de auditoria e segurança
sudo mariadb encontra_me < schema/sessoes.sql    # sessões de login
```

Sem a tabela `sessoes` o servidor recusa arrancar e indica o comando a executar.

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
node seeds/user_admin.js    # primeiro administrador (usa ADMIN_EMAIL e ADMIN_PASSWORD)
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
├── scripts/             # utilitários (gerar os ícones, normalizar telefones)
└── seeds/               # dados iniciais e de demonstração
```

O pedido segue o caminho **rota → controller → service → model**. Só `assets/css`, `assets/js` e `assets/images` são servidas como estáticas; as fotos enviadas são servidas em `/fotos`.

## Rotas

**Públicas**

| Método | Caminho | Descrição |
| --- | --- | --- |
| GET | `/` | Página inicial, pesquisa e carrossel |
| GET | `/pessoas/:id` | Detalhe de uma pessoa |
| GET | `/reportar` | Formulário de desaparecimento (exige sessão) |
| POST | `/reportar` | Grava a pessoa, a foto e o caso (exige sessão) |
| GET | `/auth` | Entrar ou criar conta |
| POST | `/auth/registar`, `/auth/entrar`, `/auth/sair` | Registo, entrada e saída |

**Área da polícia** (exigem sessão de administrador, menos `/admin/entrar`)

| Método | Caminho | Descrição |
| --- | --- | --- |
| GET, POST | `/admin/entrar` | Entrada dos agentes |
| GET | `/admin?estado=...` | Painel de casos por estado |
| POST | `/admin/casos/:id` | Muda o estado e a observação de um caso |
| GET | `/admin/perfil` | Perfil do agente |
| POST | `/admin/perfil/senha` | Altera a palavra-passe |
| GET | `/admin/registos` | Registos de auditoria e segurança |

**API (JSON, só leitura)**

| Método | Caminho | Descrição |
| --- | --- | --- |
| GET | `/api/pessoas?q=&provincia=&municipio=` | Pesquisa pública de pessoas |
| GET | `/api/pessoas/:id` | Detalhe público de uma pessoa |
| GET | `/api/provincias` | Lista das províncias |
| GET | `/api/provincias/:id/municipios` | Municípios de uma província |
| GET | `/api/municipios/:id/bairros` | Bairros de um município |

## Segurança

- Palavras-passe guardadas com `scrypt` e sal aleatório; comparação em tempo constante.
- Nova sessão em cada login (contra a fixação de sessão); cookie `httpOnly`, `sameSite=lax`, `secure` em produção e duração de 2 horas.
- Sessões guardadas na base de dados: um reinício do servidor (ou do `nodemon`) não termina as sessões abertas, e as expiradas são apagadas automaticamente.
- Os dados são validados no servidor e não só no browser:
  - o município tem de pertencer à província, e o bairro ao município;
  - as datas de nascimento têm de ser passadas;
  - os textos têm comprimento máximo;
  - telefone e email têm de ter um formato válido.
  Quando há um erro, o formulário mantém o que foi escrito, exceto a palavra-passe.
- Fotos validadas pelo conteúdo do ficheiro (assinatura JPG/PNG), não pela extensão, e gravadas com um nome aleatório.
- Bloqueio automático do login após 5 falhas por IP ou 10 por conta em 15 minutos.
- Deteção de sinais de conta comprometida: palavra-passe atual errada repetidas vezes no perfil, ou muitas alterações de casos em pouco tempo.
- Todos os eventos relevantes (entradas, falhas, bloqueios, alterações de casos e de palavra-passe) ficam na tabela `registos`, visível em `/admin/registos`.
- O `.env`, as chaves e as fotos enviadas estão excluídos do Git.

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm start` | Arranca o servidor |
| `npm run dev` | Arranca com `nodemon` |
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
