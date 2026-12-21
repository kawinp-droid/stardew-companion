-- Stardew Companion: เซฟบนคลาวด์แบบไม่ต้องล็อกอิน ใครมีรหัสเซฟก็เปิดและแก้เซฟนั้นได้
-- วางทั้งไฟล์ใน Supabase → SQL Editor → Run (รันซ้ำได้)
-- ใช้โปรเจกต์เดียวกับ Restuarush แต่แยกตาราง ไม่แตะตารางของ Restuarush

create table if not exists public.stardew_code_saves (
  id text primary key,  -- รหัสเซฟ 4 ตัว
  name text not null check (char_length(name) between 1 and 40),
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) < 200000),
  rev integer not null default 1,
  updated_at timestamptz not null default now()
);

-- ปิดการเข้าถึงตารางโดยตรง จึงดูรายการเซฟของคนอื่นไม่ได้ ต้องเรียกฟังก์ชันด้านล่างพร้อมรหัสเท่านั้น
alter table public.stardew_code_saves enable row level security;
revoke all on public.stardew_code_saves from public, anon, authenticated;

-- จำกัดรวม 200 เซฟ กันคนสร้างจนพื้นที่เต็ม
create or replace function public.stardew_save_create(p_name text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  b bytea;
  c text;
  r jsonb;
begin
  if (select count(*) from public.stardew_code_saves) >= 200 then
    raise exception 'เซฟบนคลาวด์เต็มแล้ว';
  end if;
  loop  -- สุ่มใหม่จนกว่าจะไม่ซ้ำ
    b := uuid_send(gen_random_uuid());
    c := '';
    for i in 0..3 loop
      c := c || substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', (get_byte(b, i) % 32) + 1, 1);
    end loop;
    exit when not exists (select 1 from public.stardew_code_saves s where s.id = c);
  end loop;
  insert into public.stardew_code_saves as t (id, name, data)
    values (c, p_name, p_data)
    returning to_jsonb(t) - 'data' into r;
  return r;
end $$;

create or replace function public.stardew_save_get(p_id text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select to_jsonb(t) from public.stardew_code_saves t where t.id = p_id;
$$;

-- คืน null เมื่อ rev ไม่ตรง (อีกเครื่องบันทึกไปแล้ว) หรือไม่มีเซฟนี้
create or replace function public.stardew_save_update(p_id text, p_rev integer, p_data jsonb) returns jsonb
language sql security definer set search_path = '' as $$
  update public.stardew_code_saves as t
    set data = p_data, rev = t.rev + 1, updated_at = now()
    where t.id = p_id and t.rev = p_rev
    returning to_jsonb(t) - 'data';
$$;

create or replace function public.stardew_save_rename(p_id text, p_name text) returns jsonb
language sql security definer set search_path = '' as $$
  update public.stardew_code_saves as t set name = p_name where t.id = p_id
    returning to_jsonb(t) - 'data';
$$;

create or replace function public.stardew_save_delete(p_id text) returns jsonb
language sql security definer set search_path = '' as $$
  delete from public.stardew_code_saves as t where t.id = p_id
    returning to_jsonb(t) - 'data';
$$;

revoke all on function
  public.stardew_save_create(text, jsonb), public.stardew_save_get(text),
  public.stardew_save_update(text, integer, jsonb), public.stardew_save_rename(text, text),
  public.stardew_save_delete(text) from public;
grant execute on function
  public.stardew_save_create(text, jsonb), public.stardew_save_get(text),
  public.stardew_save_update(text, integer, jsonb), public.stardew_save_rename(text, text),
  public.stardew_save_delete(text) to anon, authenticated;

notify pgrst, 'reload schema';
