-- Migração: pedidos de recuperação da palavra-passe dos cidadãos (ligação enviada por email).
-- Numa base já existente: sudo mariadb encontra_me < schema/recuperacoes.sql
-- Só se guarda o hash do código: quem lê a base não consegue usar as ligações.
create table if not exists recuperacoes(
    id int primary key auto_increment,
    usuario int not null,
    hash char(64) not null unique,
    expira bigint unsigned not null,
    usado_em timestamp null,
    criado_em timestamp not null default current_timestamp,
    index (usuario, criado_em),
    foreign key (usuario) references usuarios(id) on delete cascade
);
