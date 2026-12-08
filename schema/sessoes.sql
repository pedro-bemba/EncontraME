-- Migração: tabela das sessões de login.
-- Numa base já existente: sudo mariadb encontra_me < schema/sessoes.sql
create table if not exists sessoes(
    id varchar(128) primary key,
    dados text not null,
    expira bigint unsigned not null,
    index (expira)
);
