-- Pedidos do formulário de contato (contato.html), gravados pela Edge Function novabyte-lead.
-- Sem acesso para anon/authenticated: somente a função (service_role) grava e lê.
-- Requer supabase/security-rate-limits.sql (nb_security_reserve com escopo 'contact').
begin;
create table if not exists public.nb_leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  request_key uuid not null unique,
  name text not null check (char_length(name) between 2 and 100),
  email text check (email is null or char_length(email) <= 160),
  phone text check (phone is null or phone ~ '^[0-9]{10,11}$'),
  service text not null check (char_length(service) <= 60),
  message text not null check (char_length(message) between 10 and 5000),
  consent boolean not null check (consent),
  consent_text text not null,
  page text,
  ip_hash text check (ip_hash is null or ip_hash ~ '^[a-f0-9]{64}$'),
  user_agent text check (user_agent is null or char_length(user_agent) <= 300),
  status text not null default 'novo' check (status in ('novo', 'respondido', 'arquivado')),
  constraint nb_leads_contact_required check (email is not null or phone is not null)
);
create index if not exists nb_leads_created_at_idx on public.nb_leads (created_at desc);
alter table public.nb_leads enable row level security;
revoke all on public.nb_leads from public, anon, authenticated;
grant select, insert, update, delete on public.nb_leads to service_role;
comment on table public.nb_leads is 'Pedidos do formulário de contato da NovaByte. Dados pessoais: acesso restrito ao service_role. Guarda: 12 meses após o envio.';

-- Guarda de 12 meses: apaga pedidos enviados há mais de 12 meses e devolve quantos foram removidos.
create or replace function public.nb_leads_purge()
returns integer language plpgsql security definer set search_path = '' as $$
declare removed integer;
begin
  delete from public.nb_leads where created_at < now() - interval '12 months';
  get diagnostics removed = row_count;
  return removed;
end $$;
revoke all on function public.nb_leads_purge() from public, anon, authenticated;
grant execute on function public.nb_leads_purge() to service_role;
commit;

-- Limpeza automática diária às 03:17 (UTC) pelo pg_cron do Supabase.
-- Rodar fora da transação acima. cron.schedule com o mesmo nome substitui o agendamento, então pode rodar de novo.
create extension if not exists pg_cron with schema pg_catalog;
select cron.schedule('nb-leads-purge-12-meses', '17 3 * * *', $$select public.nb_leads_purge()$$);
