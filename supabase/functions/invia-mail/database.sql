-- Mail automatiche: invio dopo ogni nuova richiesta brochure o firma del Manifesto.
create extension if not exists pg_net with schema extensions;

alter table public.brochure_requests add column if not exists email_sent_at timestamptz;

-- Chiave dell'app Microsoft: creata dalla funzione «invia-mail» e cifrata nel Vault.
-- Solo il ruolo di servizio la può leggere o salvare e la prima salvata non si sovrascrive.
create or replace function public.invia_mail_key()
returns jsonb language sql stable security definer set search_path = '' as $$
  select decrypted_secret::jsonb from vault.decrypted_secrets where name = 'invia_mail_key';
$$;
create or replace function public.invia_mail_save_key(_key jsonb, _caller text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform vault.create_secret(_key::text, 'invia_mail_key', 'Chiave app ZIRRAFA invio mail dal sito');
  perform vault.create_secret(_caller, 'invia_mail_caller', 'Chiave pubblica con cui il database chiama la funzione');
end $$;
revoke all on function public.invia_mail_key() from public, anon, authenticated;
revoke all on function public.invia_mail_save_key(jsonb, text) from public, anon, authenticated;
grant execute on function public.invia_mail_key() to service_role;
grant execute on function public.invia_mail_save_key(jsonb, text) to service_role;

-- === PARTE 2: da qui in poi solo dopo la mail di prova riuscita ===
create or replace function public.queue_mail(_type text, _id uuid)
returns void language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://kjannsuagspzndrgnoym.supabase.co/functions/v1/invia-mail',
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'invia_mail_caller')),
    body := jsonb_build_object('type', _type, 'id', _id),
    timeout_milliseconds := 15000
  );
$$;
revoke all on function public.queue_mail(text, uuid) from public, anon, authenticated;

create or replace function public.queue_mail_on_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  begin
    perform public.queue_mail(tg_argv[0], new.id);
  exception when others then
    raise warning 'mail non accodata: %', sqlerrm; -- la richiesta si salva comunque
  end;
  return null;
end $$;
revoke all on function public.queue_mail_on_insert() from public, anon, authenticated;

-- Chi inserisce dal sito non può scrivere la data di invio.
create or replace function public.clear_brochure_email_sent()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.email_sent_at := null;
  return new;
end $$;

drop trigger if exists brochure_clear_sent on public.brochure_requests;
create trigger brochure_clear_sent before insert on public.brochure_requests
  for each row execute function public.clear_brochure_email_sent();

drop trigger if exists brochure_send_mail on public.brochure_requests;
create trigger brochure_send_mail after insert on public.brochure_requests
  for each row execute function public.queue_mail_on_insert('brochure');

drop trigger if exists manifesto_send_mail on public.manifesto_signatures;
create trigger manifesto_send_mail after insert on public.manifesto_signatures
  for each row execute function public.queue_mail_on_insert('manifesto');

-- Avviso interno a Claudia per i messaggi del modulo zirrafa.com/scrivici.
alter table public.contact_requests add column if not exists notice_sent_at timestamptz;
create or replace function public.clear_contact_notice_sent()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.notice_sent_at := null;
  return new;
end $$;
drop trigger if exists contact_clear_sent on public.contact_requests;
create trigger contact_clear_sent before insert on public.contact_requests
  for each row execute function public.clear_contact_notice_sent();
drop trigger if exists contact_send_notice on public.contact_requests;
create trigger contact_send_notice after insert on public.contact_requests
  for each row when (new.subject = 'Scrivici - mail del 4 gennaio')
  execute function public.queue_mail_on_insert('contatto');

-- Ogni 10 minuti riprova le mail non partite, solo per righe nate dopo l'attivazione
-- e nelle ultime 24 ore: chi ha firmato o chiesto la brochure prima non riceve nulla.
create or replace function public.retry_mail()
returns void language plpgsql security definer set search_path = '' as $$
declare
  _start constant timestamptz := '__ATTIVAZIONE__';
  _r record;
begin
  for _r in
    (select 'brochure' as t, id from public.brochure_requests
      where email_sent_at is null and created_at > greatest(_start, now() - interval '24 hours')
        and created_at < now() - interval '2 minutes' order by created_at limit 20)
    union all
    (select 'manifesto', id from public.manifesto_signatures
      where thanks_email_sent_at is null and signed_at > greatest(_start, now() - interval '24 hours')
        and signed_at < now() - interval '2 minutes' order by signed_at limit 50)
    union all
    (select 'contatto', id from public.contact_requests
      where subject = 'Scrivici - mail del 4 gennaio' and notice_sent_at is null
        and created_at > greatest(_start, now() - interval '24 hours')
        and created_at < now() - interval '2 minutes' order by created_at limit 20)
  loop
    perform public.queue_mail(_r.t, _r.id);
  end loop;
end $$;
revoke all on function public.retry_mail() from public, anon, authenticated;

select cron.schedule('riprova-mail', '*/10 * * * *', 'select public.retry_mail()');
