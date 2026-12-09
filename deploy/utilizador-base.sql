-- Utilizador da aplicação na base de dados, só com o que precisa (ler e escrever dados).
-- Não pode criar nem alterar tabelas: as migrações correm com "sudo mariadb".
-- Antes de executar, troque TROQUE_POR_UMA_PALAVRA_PASSE_FORTE (ex.: openssl rand -base64 32)
-- e use a mesma em DB_PASSWORD no .env. Executar: sudo mariadb < deploy/utilizador-base.sql
create user if not exists 'encontra_me'@'localhost' identified by 'TROQUE_POR_UMA_PALAVRA_PASSE_FORTE';
grant select, insert, update, delete on encontra_me.* to 'encontra_me'@'localhost';
flush privileges;
