-- Cupons de ativação do PRO vitalício (link entregável em checkouts externos como Wiapy)
-- (02/12) Aplicado em produção via MCP — este arquivo é referência.

create table if not exists public.cupom_vitalicio (
  codigo       text primary key,
  descricao    text,
  limite_usos  integer,
  usos         integer not null default 0,
  ativo        boolean not null default true,
  criado_em    timestamptz not null default now(),
  criado_por   uuid references auth.users(id)
);
alter table public.cupom_vitalicio enable row level security;

create table if not exists public.cupom_vitalicio_log (
  id          bigserial primary key,
  codigo      text not null,
  user_id     uuid not null references auth.users(id) on delete cascade,
  ativado_em  timestamptz not null default now(),
  origem      text
);
create index if not exists cupom_vitalicio_log_codigo_ativado on public.cupom_vitalicio_log(codigo, ativado_em desc);
alter table public.cupom_vitalicio_log enable row level security;

create or replace function public.ativar_cupom_vitalicio(p_codigo text, p_origem text default null)
returns json language plpgsql security definer set search_path = 'public', 'auth'
as $$
declare
  v_user_id uuid := auth.uid();
  v_cupom   record;
  v_profile record;
begin
  if v_user_id is null then return json_build_object('ok', false, 'erro', 'nao_logado'); end if;
  select plano, pro_expira_em, assinatura_status into v_profile from public.profiles where id = v_user_id;
  if v_profile.plano = 'pro' and (v_profile.pro_expira_em is null or v_profile.pro_expira_em > now()) then
    return json_build_object('ok', true, 'ja_era_pro', true, 'vitalicia', v_profile.pro_expira_em is null);
  end if;
  select * into v_cupom from public.cupom_vitalicio where codigo = lower(trim(p_codigo));
  if not found or not v_cupom.ativo then return json_build_object('ok', false, 'erro', 'cupom_invalido'); end if;
  if v_cupom.limite_usos is not null and v_cupom.usos >= v_cupom.limite_usos then
    return json_build_object('ok', false, 'erro', 'cupom_esgotado');
  end if;
  update public.profiles set plano='pro', pro_expira_em=null, assinatura_origem='wiapy', assinatura_status='vitalicia' where id = v_user_id;
  update public.cupom_vitalicio set usos = usos + 1 where codigo = v_cupom.codigo;
  insert into public.cupom_vitalicio_log (codigo, user_id, origem) values (v_cupom.codigo, v_user_id, p_origem);
  return json_build_object('ok', true, 'vitalicia', true);
end;
$$;

revoke all on function public.ativar_cupom_vitalicio(text, text) from public;
grant execute on function public.ativar_cupom_vitalicio(text, text) to authenticated;

-- Primeiro cupom (Wiapy):
insert into public.cupom_vitalicio (codigo, descricao, limite_usos, ativo)
values ('wiapy-r17-2z8k4q', 'Entregavel Wiapy - PRO vitalicio R$ 17', null, true)
on conflict (codigo) do nothing;
