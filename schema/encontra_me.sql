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