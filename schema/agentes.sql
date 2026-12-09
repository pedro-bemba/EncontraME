-- Migração: papéis e estado dos agentes.
-- Numa base já existente: sudo mariadb encontra_me < schema/agentes.sql
-- papel: só os gestores criam, desativam e redefinem a palavra-passe de agentes
-- ativo: agentes desativados não entram e as sessões abertas terminam
-- trocar_senha: obriga a escolher uma palavra-passe nova na próxima entrada (senhas temporárias)
alter table administradores
    add column if not exists papel enum('agente','gestor') not null default 'agente' after provincia,
    add column if not exists ativo boolean not null default true after papel,
    add column if not exists trocar_senha boolean not null default false after ativo;

-- o primeiro administrador (criado por seeds/user_admin.js) passa a gestor, se ainda não houver nenhum
update administradores set papel = 'gestor'
where id = (select id from (select min(id) as id from administradores) as primeiro)
  and not exists (select 1 from (select id from administradores where papel = 'gestor') as gestores);
