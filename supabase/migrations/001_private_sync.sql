-- Eseguire nel SQL editor del proprio progetto. Creare UN utente dal pannello Auth,
-- disabilitare "Allow new users to sign up". Nessun service_role nel client.
create table if not exists public.gym_owner (user_id uuid primary key references auth.users(id));
alter table public.gym_owner enable row level security;
-- Inserire manualmente l'UUID del proprio utente, senza committarlo:
-- insert into public.gym_owner(user_id) values ('UUID-DEL-PROPRIETARIO');
create table if not exists public.gym_records (
 owner_id uuid not null references auth.users(id) on delete cascade,
 record_id text not null,
 payload jsonb not null,
 updated_at timestamptz not null default now(),
 primary key (owner_id,record_id),
 constraint no_local_photos check (payload->>'kind' <> 'body_photos_local'),
 constraint valid_identity check (payload->>'id'=record_id)
);
create table if not exists public.gym_operations (
 owner_id uuid not null references auth.users(id) on delete cascade,
 op_id text not null,
 created_at timestamptz not null default now(),
 primary key (owner_id,op_id)
);
alter table public.gym_records enable row level security;
alter table public.gym_operations enable row level security;
create policy "private owner read" on public.gym_records for select to authenticated using (owner_id=auth.uid() and exists(select 1 from public.gym_owner where user_id=auth.uid()));
create policy "owner membership" on public.gym_owner for select to authenticated using(user_id=auth.uid());
-- Nessuna policy INSERT/UPDATE diretta: soltanto la RPC verificata.
create or replace function public.apply_gym_record(p_record_id text,p_payload jsonb,p_op_id text)
returns void language plpgsql security definer set search_path=public as $$
begin
 if auth.uid() is null or not exists(select 1 from public.gym_owner where user_id=auth.uid()) then raise exception 'Accesso privato richiesto'; end if;
 if p_payload->>'kind'='body_photos_local' or p_payload->>'id'<>p_record_id or (p_payload->>'version')::integer<1 then raise exception 'Record non valido';end if;
 insert into public.gym_operations(owner_id,op_id) values(auth.uid(),p_op_id) on conflict do nothing;
 if not found then return;end if;
 -- Une copie obsoleta non può resuscitare una cancellazione persistente.
 if exists(select 1 from public.gym_records where owner_id=auth.uid() and record_id=p_record_id and payload->>'deleted'='true') and coalesce(p_payload->>'deleted','false')<>'true' then return;end if;
 -- Il client invia prima i pendenti: l'operazione locale prevale sullo snapshot remoto.
 insert into public.gym_records(owner_id,record_id,payload) values(auth.uid(),p_record_id,p_payload)
 on conflict(owner_id,record_id) do update set payload=jsonb_set(excluded.payload,'{version}',to_jsonb(greatest((excluded.payload->>'version')::integer,(gym_records.payload->>'version')::integer+1))),updated_at=now();
end;$$;
revoke all on function public.apply_gym_record(text,jsonb,text) from public,anon;
grant execute on function public.apply_gym_record(text,jsonb,text) to authenticated;

-- Commit dell'intera coda: inventario e spese diventano visibili insieme.
create or replace function public.apply_gym_batch(p_operations jsonb)
returns void language plpgsql security definer set search_path=public as $$
declare op jsonb; balance numeric;
begin
 if auth.uid() is null or not exists(select 1 from public.gym_owner where user_id=auth.uid()) then raise exception 'Accesso privato richiesto';end if;
 -- Serializza due dispositivi dello stesso proprietario.
 perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text,0));
 if jsonb_typeof(p_operations)<>'array' or jsonb_array_length(p_operations)>200000 then raise exception 'Batch non valido';end if;
 for op in select value from jsonb_array_elements(p_operations) loop
  perform public.apply_gym_record(op->>'record_id',op->'payload',op->>'op_id');
 end loop;
 select coalesce(sum((payload->>'amount')::numeric),0) into balance from public.gym_records where owner_id=auth.uid() and payload->>'kind'='zeni_transactions' and coalesce((payload->>'deleted')::boolean,false)=false;
 if balance<0 then raise exception 'Conflitto acquisti tra dispositivi: saldo cloud insufficiente. Batch non applicato, dati locali conservati.';end if;
end;$$;
revoke all on function public.apply_gym_batch(jsonb) from public,anon;
grant execute on function public.apply_gym_batch(jsonb) to authenticated;
-- La singola operazione è invocabile solo dalla RPC batch security definer.
revoke execute on function public.apply_gym_record(text,jsonb,text) from authenticated;
