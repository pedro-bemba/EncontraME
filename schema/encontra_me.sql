create database encontra_me;
use encontra_me;

create provincias(
    id int primary key auto_increment,
    nome varchar(100) not null unique,
    capital varchar(100) not null unique,
    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp
);

create municipios(
    id int primary key auto_increment,
    nome varchar(100) not null,
    provincia int not null,
    foreign key(provincia) references provincias(id),
    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp
);

create bairros(
    id int primary key auto_increment,
    nome varchar(100) not null unique,
    municipio int not null,
    foreign key(municipio) references municipios(id),
    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp
);

create usuarios(
    id int primary key auto_increment,
    nome_completo varchar(100) not null unique,
    telefone varchar(100) not null unique,
    email varchar(255) unique,
    aniversario date not null,
    
    provincia int not null,
    foreign key(provincia) references provincias(id),

    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp
);

create pessoas(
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
    
    foreign key(provincia) references provincias(id),
    foreign key(municipio) references municipios(id),
    foreign key(bairro) references bairros(id),
    
    foreign key(usuario) references usuarios(id),
    
    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp
);

create administradores(
    id int primary key auto_increment,
    nome varchar(100) not null,
    sobrenome varchar(100) not null,
    bi varchar(14) not null unique,
    nip varchar(255) not null unique,
    aniversario date not null,

    telefone varchar(100) not null unique,
    email varchar(255) not null unique,
    foto varchar(255),

    senha varchar(255) not null,

    provincia int not null,
    foreign key(provincia) references provincias(id),

    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp
);

create casos(
    admin int not null,
    pessoa int not null,

    foreign key(administradores) references administradores(id),
    foreign key(pessoas) references pessoas(id),
    
    estado enum('resolvido','falsamente reportado','cancelado','em andamento','arquivado') not null,
    observacao text,

    criado_em timestamp,
    atualizado_em timestamp on update current_timestamp,
    
    (admin, pessoa) unique key
);