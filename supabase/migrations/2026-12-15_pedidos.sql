-- Pedidos da captação (fluxo validado em 15/12/2026). Base do futuro CRM:
-- cada pedido nasce com linha, classe, resposta da triagem e status de
-- atendimento. As respostas completas ficam em `respostas` (jsonb).
-- Rodar uma vez no SQL Editor do Supabase.

create table if not exists pedidos (
  id uuid primary key default gen_random_uuid(),
  numero text unique not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Quem
  nome text not null,
  whatsapp text not null,
  propriedade text,
  municipio text,
  uf text,

  -- Qualificação
  linha text not null check (linha in ('irrigacao', 'bateria')),
  necessidade text,
  atividades text[],
  porte text,                 -- "25 cv" ou "paga demanda / queda"
  prazo text,
  decisor text,

  -- Triagem
  resposta text not null check (resposta in ('proposta', 'falta_dado', 'engenheiro', 'nao_atende', 'caminho_curto')),
  classe text not null check (classe in ('quente', 'morno', 'frio')),
  motivos text[],
  faltando text[],
  notas_internas text[],

  -- CRM (preenchido pela equipe depois)
  status text not null default 'novo'
    check (status in ('novo', 'em_contato', 'proposta_enviada', 'negociando', 'ganho', 'perdido', 'aguardando')),
  responsavel text,
  proximo_contato date,
  valor_proposta numeric,      -- interno; nunca vai para o site
  motivo_perda text,

  -- Origem do anúncio
  utm_source text,
  utm_medium text,
  utm_campaign text,
  pagina text,

  respostas jsonb not null
);

create index if not exists pedidos_created_idx on pedidos (created_at desc);
create index if not exists pedidos_status_idx on pedidos (status);
create index if not exists pedidos_classe_idx on pedidos (classe);

-- Só o servidor (service_role) grava e lê. Nada é público.
alter table pedidos enable row level security;

-- Anexos reaproveitam o bucket privado `orcamentos-anexos` (supabase/schema.sql).
