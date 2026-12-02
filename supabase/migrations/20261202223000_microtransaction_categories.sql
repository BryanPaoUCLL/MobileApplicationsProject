insert into public.categories (slug, name, parent_slug, sort_order)
values ('daily_rewards_pass', 'Daily rewards pass', 'microtransaction', 36);

create function public.record_microtransaction(
  purchase_id uuid,
  game_id uuid,
  item_name text,
  amount_minor bigint,
  currency_code text,
  purchased_on timestamptz,
  purchase_quantity integer,
  purchase_category text
)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
begin
  if owner_id is null then
    raise exception 'Sign in to record a purchase' using errcode = '42501';
  end if;

  if game_id is null or amount_minor is null or amount_minor not between 1 and 9007199254740991
    or purchase_quantity is null or purchase_quantity < 1
    or not exists (
      select 1 from public.currencies c
      where c.code = record_microtransaction.currency_code and c.is_enabled
    )
    or not exists (
      select 1 from public.categories c
      where c.slug = purchase_category and c.is_active
        and (c.slug = 'microtransaction' or c.parent_slug = 'microtransaction')
    )
  then
    raise exception 'Invalid purchase details' using errcode = '22023';
  end if;

  insert into public.products (id, user_id, game_id, category_slug, name)
  values (purchase_id, owner_id, game_id, purchase_category, trim(item_name))
  on conflict (id) do nothing;

  insert into public.purchases (id, user_id, product_id, amount_minor, currency_code, purchased_at, quantity)
  values (purchase_id, owner_id, purchase_id, amount_minor, currency_code, coalesce(purchased_on, now()), purchase_quantity)
  on conflict (id) do nothing;

  if not exists (
    select 1 from public.purchases p
    join public.products product on product.id = p.product_id and product.user_id = p.user_id
    where p.id = purchase_id and p.user_id = owner_id
      and product.game_id = record_microtransaction.game_id
      and product.category_slug = purchase_category and product.name = trim(item_name)
      and p.amount_minor = record_microtransaction.amount_minor
      and p.currency_code = record_microtransaction.currency_code
      and p.quantity = purchase_quantity
      and (purchased_on is null or p.purchased_at = purchased_on)
  ) then
    raise exception 'Purchase ID already used' using errcode = '23505';
  end if;
end;
$$;

revoke execute on function public.record_microtransaction(uuid, uuid, text, bigint, text, timestamptz, integer, text)
from public, anon;
grant execute on function public.record_microtransaction(uuid, uuid, text, bigint, text, timestamptz, integer, text)
to authenticated;

create or replace function public.record_microtransaction(
  purchase_id uuid,
  game_id uuid,
  item_name text,
  amount_minor bigint,
  currency_code text,
  purchased_on timestamptz,
  purchase_quantity integer
)
returns void
language sql
security invoker
set search_path = ''
as $$
  select public.record_microtransaction(
    purchase_id, game_id, item_name, amount_minor, currency_code, purchased_on, purchase_quantity,
    coalesce(
      (select product.category_slug from public.products product
       where product.id = purchase_id and product.user_id = auth.uid()),
      'microtransaction'
    )
  );
$$;

-- Classify older entries only when the game and item name identify the type.
with matched_products as (
  select p.id,
    case
      when (g.name = 'Genshin Impact' and p.name = 'Blessing of the Welkin Moon')
        or (g.name = 'Honkai: Star Rail' and p.name = 'Express Supply Pass')
        then 'daily_rewards_pass'
      when (g.name = 'Genshin Impact' and p.name in ('Gnostic Hymn', 'Gnostic Chorus'))
        or (g.name = 'Honkai: Star Rail' and p.name in ('Nameless Glory', 'Nameless Medal'))
        then 'battle_pass'
      when (g.name = 'Apex Legends' and p.name ~ '^[0-9][0-9,]* Apex Coins$')
        or (g.name = 'Fortnite' and p.name ~ '^[0-9][0-9,]* V-Bucks$')
        or (g.name = 'Genshin Impact' and p.name ~ '^[0-9][0-9,]* Genesis Crystals$')
        or (g.name = 'Honkai: Star Rail' and p.name ~ '^[0-9][0-9,]* Oneiric Shards$')
        then 'virtual_currency'
    end as category_slug
  from public.products p
  join public.games g on g.id = p.game_id
  where p.category_slug = 'microtransaction'
)
update public.products p
set category_slug = matched.category_slug
from matched_products matched
where p.id = matched.id and matched.category_slug is not null;
