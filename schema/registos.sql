-- Migração: tabela de registos de auditoria e segurança.
-- Numa base já existente: sudo mariadb encontra_me < schema/registos.sql
create table if not exists registos(
    id bigint primary key auto_increment,
    tipo varchar(50) not null,
    gravidade enum('info','aviso','critico') not null default 'info',
    admin int,
    usuario int,
    alvo varchar(255),
    ip varchar(45),
    detalhe varchar(500),
    criado_em timestamp not null default current_timestamp,
    index (tipo, criado_em),
    index (ip, criado_em),
    index (gravidade, criado_em),
    foreign key (admin) references administradores(id) on delete set null,
    foreign key (usuario) references usuarios(id) on delete set null
);
