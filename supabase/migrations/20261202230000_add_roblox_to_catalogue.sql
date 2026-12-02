insert into public.companies (name, user_id)
values ('Roblox Corporation', null)
on conflict (lower(name)) do nothing;

insert into public.games (name, user_id)
values ('Roblox', null)
on conflict (lower(name)) do update set name = excluded.name
where games.name <> excluded.name;

insert into public.game_companies (game_id, company_id, role, is_primary, user_id)
select game.id, company.id, 'publisher', true, null
from public.games game
cross join public.companies company
where game.name = 'Roblox' and lower(company.name) = 'roblox corporation'
on conflict (game_id, company_id, role) do update set is_primary = excluded.is_primary;

insert into public.game_genres (game_id, genre_slug)
select id, 'sandbox' from public.games where name = 'Roblox'
on conflict (game_id, genre_slug) do nothing;
