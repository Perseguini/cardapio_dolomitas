-- =========================================================
-- DOLOMITAS — banco de dados (cole no SQL Editor do Supabase e clique em RUN)
-- =========================================================
create table public.produtos (
  id          bigint generated always as identity primary key,
  name        text not null,
  category    text not null check (category in ('Chopes','Drinks','Bebidas','Porções')),
  description text,
  details     text[] not null default '{}',
  price       numeric(10,2),            -- null = sem preço exibido
  emoji       text default '🍽️',
  tag         text,
  available   boolean not null default true,
  created_at  timestamptz not null default now()
);

-- Segurança (RLS): ligada, com regras explícitas
alter table public.produtos enable row level security;

-- Clientes (sem login) só enxergam produtos ativos
create policy "publico le produtos ativos" on public.produtos
  for select to anon using (available = true);

-- Admin logado pode ver, criar, editar e excluir tudo
create policy "admin gerencia produtos" on public.produtos
  for all to authenticated using (true) with check (true);

-- Permissões de acesso à tabela (sem isso a API responde 403)
grant usage on schema public to anon, authenticated;
grant select on public.produtos to anon;
grant select, insert, update, delete on public.produtos to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Produtos iniciais
insert into public.produtos (name, category, description, details, emoji, tag) values
('Pilsen','Chopes','Leve, refrescante e equilibrada. O carro-chefe da casa.','{"4% vol","10 IBU"}','🍺','CLÁSSICO'),
('Session IPA','Chopes','Lupulada e leve, para beber com calma.','{"4,4% vol","31,3 IBU"}','🍻','AROMÁTICA'),
('American IPA','Chopes','Amargor marcante e aroma de lúpulo.','{"6,2% vol","46,8 IBU"}','🍺','INTENSA'),
('Witbier','Chopes','Cerveja de trigo, suave e refrescante.','{"4,4% vol","8,4 IBU"}','🍺','REFRESCANTE'),
('German Pils','Chopes','Seca, limpa e de amargor equilibrado.','{"4% vol","22,3 IBU"}','🍻','EQUILIBRADA'),
('Stout','Chopes','Escura, encorpada e de final torrado.','{"6% vol","34 IBU"}','🍺','ENCORPADA');
