alter table comandas
  add column if not exists servidor_publico boolean not null default false;

create table if not exists logs (
  id bigserial primary key,
  usuario_id integer references usuarios(id) on delete set null,
  usuario_nome varchar(120) not null default 'sistema',
  acao varchar(40) not null,
  entidade varchar(40),
  entidade_id varchar(40),
  detalhe varchar(300),
  criado_em timestamptz not null default now()
);

create index if not exists idx_logs_criado_em on logs (criado_em desc);
create index if not exists idx_logs_acao on logs (acao);
