# profiles güven kolonları

`20261128180000_protect_profile_trust.sql` yalnızca `postgres` rolüyle uygulanır. Başka bir rol dosyanın başındaki kontrolde `42501` hatası alır ve transaction geri alınır.

Hosted Supabase migration çalıştırıcısı ve hosted SQL Editor `postgres` rolüdür. Local SQL Editor `supabase_admin` olduğu için bu dosyayı oraya yapıştırmak hata verir. Dosyayı migration olarak uygulayın.

Bu dosya ilk yöneticiyi atamaz. Aşağıdaki manuel işlem, migration başarıyla uygulandıktan sonra ayrı çalıştırılır.

## Migration öncesi izin görüntüsü

Depodaki açık yetki şudur:

```sql
grant select, insert, update on public.profiles to authenticated;
```

Migration dosyaları `anon` veya `service_role` için `profiles` yetkisi vermez. Canlı veritabanında platformun eklediği yetkiler bu depoda yoktur. Uygulamadan önce şu sonucu saklayın; geri almada bu liste esastır:

```sql
select grantee, privilege_type, is_grantable
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, privilege_type;

select grantee, column_name, privilege_type, is_grantable
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'profiles'
order by grantee, column_name, privilege_type;
```

## İlk yönetici atama

Bunu migration dosyasına koymayın. Hosted SQL Editor’da `postgres`, local SQL Editor’da `supabase_admin` olarak çalışır. İkisi de trigger’ın kabul ettiği rollerdir. `authenticated` ve `service_role` bu güncellemeyi yapamaz.

`<yönetici-kullanıcının-uuid-değeri>` yerine `auth.users` içindeki gerçek kullanıcı kimliğini yazın. Eşleşme yoksa `ROW_COUNT` sıfır olur, işlem `P0002` ile durur ve `role` değişmez.

```sql
begin;
select pg_catalog.pg_advisory_xact_lock(841120261745);
select pg_catalog.set_config('pulse.profile_trust', 'on', true);

do $$
declare
  updated_count integer;
begin
  update public.profiles
  set role = 'admin'
  where id = '<yönetici-kullanıcının-uuid-değeri>'::uuid;

  get diagnostics updated_count = row_count;

  if updated_count <> 1 then
    raise exception 'expected to update 1 profile, updated %', updated_count
      using errcode = 'P0002';
  end if;
end $$;
commit;
```

Sonraki yetki değişiklikleri bu SQL ile değil, giriş yapmış bir yöneticinin `admin_set_profile_access(uuid, text, boolean)` çağrısıyla yapılır. Yönetici kendi satırını bu fonksiyonla değiştiremez. Son yönetici kaldırılamaz.

## Migration sonrası tablo yetkileri

`authenticated` rolünde kalan yetkiler tablo düzeyinde `SELECT` ve güvenli kolonlarda `INSERT` ile `UPDATE` olur. `public` ve `anon` rollerinin tablo yetkileri tamamen kalkar.

Migration şu yetkileri açıkça kaldırır:

- `authenticated`: `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`
- `service_role`: `DELETE`, `TRUNCATE`, `REFERENCES`, `TRIGGER`

`service_role` üzerindeki `SELECT`, `INSERT` ve `UPDATE` durur. Sunucu anahtarı bu üç yetkiyi kullanmaya devam eder. Trust kolonlarını bu rol yine değiştiremez; trigger yalnızca `postgres` ve `supabase_admin` rollerine izin verir. Projede `service_role` ile `profiles` satırı silen bir sunucu akışı yoktur. Hesap silme yalnızca cihazdaki depoyu temizler.

`TRUNCATE` satır güvenliğine tabi değildir. `REFERENCES` ve `TRIGGER` uygulamanın profil akışında kullanılmaz. `DELETE`, `authenticated` rolünde politika da olmadığı hâlde ayrıca kaldırılır.

`MAINTAIN` yalnızca PostgreSQL 17 ve sonrasında vardır. Migration `server_version_num` değerini okur. Değer `170000` veya daha büyükse `MAINTAIN` hem `authenticated` hem `service_role` rolünden dinamik SQL ile kalkar. PostgreSQL 16 ve öncesinde bu komut ayrıştırılmaz ve migration hata vermez.

## Geri alma

Önce saklanan yetki görüntüsüne bakın. Görüntü yalnızca `authenticated` için `SELECT`, `INSERT` ve `UPDATE` gösteriyorsa aşağıdaki işlem depodaki eski hâli kurar. Bu betik `authenticated` ve `service_role` rollerinden kaldırılan `DELETE` yetkisini geri vermez. `TRUNCATE`, `REFERENCES`, `TRIGGER` ve `MAINTAIN` yetkilerini de geri vermez. Görüntüde `service_role` için `DELETE` varsa, onu ve görüntüdeki diğer platform yetkilerini satırlara göre ayrıca geri verin. Bu betik o yetkileri uydurmaz.

```sql
begin;

drop trigger if exists profiles_protect_trust on public.profiles;
drop function if exists public.admin_set_profile_access(uuid, text, boolean);
drop function if exists public.protect_profile_trust();

revoke insert, update on table public.profiles from authenticated;
grant select, insert, update on table public.profiles to authenticated;

commit;
```

`postgres` sahibinin doğal sahip yetkisi bu migration tarafından kaldırılmaz. Geri almada ona `GRANT` gerekmez.
