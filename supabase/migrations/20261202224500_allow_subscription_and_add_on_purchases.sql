-- Game offer cards can also log a subscription charge or a paid add-on.
create or replace function public.record_microtransaction(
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
        and (c.slug in ('microtransaction', 'subscription', 'dlc') or c.parent_slug = 'microtransaction')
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
