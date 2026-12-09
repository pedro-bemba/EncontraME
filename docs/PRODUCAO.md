# Pôr o Encontra-me em produção

Guia para um servidor Linux (Ubuntu 24.04 ou Debian 12) com Nginx, MariaDB e Node.js. Os ficheiros de configuração estão em `deploy/`.

## 1. Servidor

```bash
sudo apt update && sudo apt install -y nginx mariadb-server certbot python3-certbot-nginx git
# Node.js 20 ou mais recente (ex.: pelo NodeSource ou pelo nvm)
node -v

# firewall: só SSH e Nginx (a base de dados e o Node não ficam expostos)
sudo ufw allow OpenSSH && sudo ufw allow 'Nginx Full' && sudo ufw enable
```

A MariaDB deve ouvir só em `127.0.0.1` (é o padrão; confirme `bind-address` em `/etc/mysql/mariadb.conf.d/50-server.cnf`).

## 2. Código e utilizador do sistema

```bash
sudo useradd --system --home /srv/encontra-me --shell /usr/sbin/nologin encontra
sudo git clone https://github.com/pedro-bemba/EncontraME.git /srv/encontra-me
cd /srv/encontra-me
sudo npm ci --omit=dev
sudo mkdir -p assets/uploads/fotos
sudo chown -R root:encontra /srv/encontra-me
sudo chown -R encontra:encontra /srv/encontra-me/assets/uploads
```

O código pertence ao root e o serviço só pode escrever na pasta das fotos.

## 3. Base de dados

```bash
sudo mariadb < schema/encontra_me.sql            # base e todas as tabelas
# edite deploy/utilizador-base.sql e troque a palavra-passe antes de executar
sudo mariadb < deploy/utilizador-base.sql        # utilizador da aplicação, só leitura e escrita de dados
```

## 4. Configuração (`/srv/encontra-me/.env`)

```bash
sudo cp .env.example .env && sudo chown root:encontra .env && sudo chmod 640 .env
```

| Variável | Valor em produção |
| --- | --- |
| `NODE_ENV` | `production` |
| `PORT` | `3000` (só ouvido pelo Nginx) |
| `DB_USER`, `DB_PASSWORD` | O utilizador criado no passo 3 |
| `SESSION_SECRET` | `openssl rand -hex 48` (pelo menos 32 caracteres) |
| `TRUST_PROXY` | `1` (obrigatório: sem ele ninguém consegue entrar, porque o cookie só vai por HTTPS) |
| `SITE_URL` | `https://encontra-me.ao` |
| `SMTP_*` | O servidor de email (recuperação da palavra-passe e avisos) |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Só para criar o primeiro gestor; apague a palavra-passe depois |

Ao arrancar em produção, a aplicação recusa-se a correr sem `TRUST_PROXY` ou com um `SESSION_SECRET` fraco, e avisa se faltar `SITE_URL`, `SMTP_HOST` ou se a `ADMIN_PASSWORD` ainda estiver no `.env`.

## 5. Dados iniciais

```bash
cd /srv/encontra-me
# o .env é lido automaticamente (o utilizador encontra pode lê-lo)
sudo -u encontra npm run seed:localizacoes
sudo -u encontra node seeds/user_admin.js   # primeiro gestor
```

Troque os dados de exemplo do gestor em `seeds/user_admin.js` (BI, NIP, telefone) antes de o executar. Depois, apague `ADMIN_PASSWORD` do `.env`. Os outros agentes criam-se em `/admin/agentes`.

**Não** execute `npm run seed:demo` nem `npm test` em produção (ambos recusam-se).

### Se o gestor perder a palavra-passe

Na aplicação, só um gestor redefine palavras-passe. Se o único gestor perder a sua, gere uma temporária no servidor:

```bash
cd /srv/encontra-me
sudo -u encontra node scripts/redefinir_gestor.js gestor@policia.ao            # --ativar se a conta estiver desativada
```

A palavra-passe temporária aparece uma vez e tem de ser trocada na entrada seguinte. A ação fica nos registos de segurança como crítica. Para evitar chegar aqui, tenha sempre pelo menos dois gestores.

## 6. Serviço e Nginx

```bash
sudo cp deploy/encontra-me.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now encontra-me
systemctl status encontra-me

sudo cp deploy/nginx.conf /etc/nginx/sites-available/encontra-me    # troque o domínio
sudo ln -s /etc/nginx/sites-available/encontra-me /etc/nginx/sites-enabled/
sudo certbot --nginx -d encontra-me.ao -d www.encontra-me.ao
sudo nginx -t && sudo systemctl reload nginx
```

O `deploy/nginx.conf` tem um bloco comentado para limitar `/admin` à rede da polícia (IPs das esquadras ou da VPN). É recomendado, além da regra de só computadores que a aplicação já aplica.

## 7. Cópias de segurança

```bash
sudo install -m 750 deploy/copia-seguranca.sh /usr/local/bin/encontra-me-copia
echo '30 2 * * * root /usr/local/bin/encontra-me-copia' | sudo tee /etc/cron.d/encontra-me
sudo /usr/local/bin/encontra-me-copia     # primeira cópia, para confirmar
```

O script copia todos os dias, às 2h30, a base de dados e as fotos para `/var/backups/encontra-me`. Guarda 14 dias e confirma que cada cópia se lê antes de apagar as antigas. **Copie também essa pasta para fora do servidor**: uma cópia no mesmo disco não protege de uma avaria nem de um ataque.

Para restaurar:

```bash
sudo systemctl stop encontra-me
zcat /var/backups/encontra-me/base_AAAA-MM-DD_HHMM.sql.gz | sudo mariadb encontra_me
sudo tar -xzf /var/backups/encontra-me/fotos_AAAA-MM-DD_HHMM.tar.gz -C /srv/encontra-me/assets/uploads
sudo chown -R encontra:encontra /srv/encontra-me/assets/uploads
sudo systemctl start encontra-me
```

Teste uma restauração de vez em quando, numa máquina à parte.

## 8. Monitorização

- **Estado:** `https://encontra-me.ao/saude` responde `{"estado":"ok"}`, ou 503 se a base de dados não responder. Use-o num serviço de monitorização (ex.: Uptime Kuma).
- **Registos:** `journalctl -u encontra-me -f`. Os erros internos aparecem com um código, `[erro 1a2b3c4d]`, que é o mesmo que o visitante vê na página de erro.
- **Segurança:** a página `/admin/registos` mostra os bloqueios, as entradas falhadas e as ações dos agentes.

## 9. Atualizar

```bash
cd /srv/encontra-me
sudo /usr/local/bin/encontra-me-copia          # cópia antes de atualizar
sudo git pull
sudo npm ci --omit=dev
# se houver migrações novas em schema/, aplique-as: o serviço diz quais faltam ao arrancar
sudo systemctl restart encontra-me
journalctl -u encontra-me -n 20
```

## Lista de verificação

- [ ] HTTPS ativo e HTTP a redirecionar para HTTPS
- [ ] `NODE_ENV=production`, `TRUST_PROXY=1`, `SITE_URL` com https
- [ ] `SESSION_SECRET` gerado aleatoriamente e `.env` com permissões `640`
- [ ] Utilizador da base só com `select, insert, update, delete`
- [ ] Primeiro gestor criado com dados reais e `ADMIN_PASSWORD` apagada do `.env`
- [ ] SMTP configurado e testado (peça uma recuperação de palavra-passe)
- [ ] Cópias de segurança a correr, com cópia fora do servidor
- [ ] `/saude` vigiado por um serviço de monitorização
- [ ] (Recomendado) `/admin` limitado à rede da polícia no Nginx
