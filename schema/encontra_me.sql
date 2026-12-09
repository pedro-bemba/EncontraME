create database if not exists encontra_me
    character set utf8mb4 collate utf8mb4_unicode_ci;
use encontra_me;

create table provincias(
    id int primary key auto_increment,
    nome varchar(100) not null unique,
    capital varchar(100) not null unique,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp
);

create table municipios(
    id int primary key auto_increment,
    nome varchar(100) not null,
    provincia int not null,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp,
    unique key (provincia, nome),
    foreign key (provincia) references provincias(id)
);

create table bairros(
    id int primary key auto_increment,
    nome varchar(100) not null,
    municipio int not null,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp,
    unique key (municipio, nome),
    foreign key (municipio) references municipios(id)
);

create table usuarios(
    id int primary key auto_increment,
    nome_completo varchar(150) not null,
    telefone varchar(20) not null unique,
    email varchar(255) unique,
    senha varchar(255) not null,
    aniversario date not null,
    provincia int not null,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp,
    foreign key (provincia) references provincias(id)
);

create table pessoas(
    id int primary key auto_increment,
    nome varchar(100) not null,
    sobrenome varchar(100) not null,
    bi varchar(14) unique,
    aniversario date not null,
    foto varchar(255) not null,
    descricao text,
    usuario int not null,
    relacao enum('familia','encarregado','outro') not null,
    provincia int not null,
    municipio int,
    bairro int,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp,
    foreign key (usuario) references usuarios(id),
    foreign key (provincia) references provincias(id),
    foreign key (municipio) references municipios(id),
    foreign key (bairro) references bairros(id)
);

create table administradores(
    id int primary key auto_increment,
    nome varchar(100) not null,
    sobrenome varchar(100) not null,
    bi varchar(14) not null unique,
    nip varchar(50) not null unique,
    aniversario date not null,
    telefone varchar(20) not null unique,
    email varchar(255) not null unique,
    foto varchar(255),
    senha varchar(255) not null,
    provincia int not null,
    papel enum('agente','gestor') not null default 'agente',
    ativo boolean not null default true,
    trocar_senha boolean not null default false,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp,
    foreign key (provincia) references provincias(id)
);

create table casos(
    id int primary key auto_increment,
    pessoa int not null,
    admin int,
    estado enum('em andamento','resolvido','cancelado','falsamente reportado','arquivado')
        not null default 'em andamento',
    observacao text,
    criado_em timestamp not null default current_timestamp,
    atualizado_em timestamp not null default current_timestamp on update current_timestamp,
    foreign key (pessoa) references pessoas(id),
    foreign key (admin) references administradores(id)
);

-- registos de auditoria e segurança (pode ser executado sozinho numa base já existente)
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

-- sessões de login (express-session), guardadas para sobreviverem a reinícios do servidor
create table if not exists sessoes(
    id varchar(128) primary key,
    dados text not null,
    expira bigint unsigned not null,
    index (expira)
);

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
