-- PASO 5 · Traduce al francés las recetas que estaban en español.
-- Antes guarda una copia de los originales en `recetas_originales` (no visible desde la web).

begin;

create table if not exists public.recetas_originales (
  id bigint primary key,
  nombre text,
  ingredientes text,
  pasos text,
  guardado timestamptz not null default now()
);
alter table public.recetas_originales enable row level security;
revoke all on public.recetas_originales from anon, authenticated;

insert into public.recetas_originales (id, nombre, ingredientes, pasos)
select id, nombre, ingredientes, pasos from public."Recetas" where id in (6, 8, 11, 12)
on conflict (id) do nothing;

-- El nombre antiguo en el `where` evita pisar una receta que alguien haya cambiado entretanto.

update public."Recetas" set
  nombre = 'Gâteau au chocolat',
  ingredientes = E'Farine\nŒufs\nBeurre\nChocolat'
where id = 6 and nombre = 'Tarta de chocolate';

update public."Recetas" set
  nombre = 'Gâteau au potiron (torta de zapallo)',
  ingredientes = E'1 potiron moyen\n250 g de beurre\n1 cuillère à café de levure chimique (pas de levure de boulanger)\n250 g de sucre\n5 œufs',
  pasos = E'Faire cuire le potiron, l''égoutter, puis retirer la peau et les graines.\nBattre le beurre avec le sucre jusqu''à ce que le sucre soit dissous.\nAjouter les œufs et mélanger au batteur.\nRéduire en purée le potiron sans graines ni eau, au pilon ou au batteur, et l''ajouter à la préparation.\nAjouter la levure chimique et enfourner à 180 °C pendant 40 à 50 minutes.\nConserver au réfrigérateur.'
where id = 8 and nombre = 'Torta de Zapayo';

update public."Recetas" set
  nombre = 'Hauts de cuisse de poulet, tortillas et champignons',
  ingredientes = E'Hauts de cuisse de poulet, ail, sel, poivre noir, gingembre, cumin, noix de muscade, beurre, huile d''olive\nTortillas (du commerce)\nChampignons, oignon, vin rouge, miel'
where id = 11 and nombre = 'Contramuslos con tortillas y champiñones';

update public."Recetas" set nombre = 'Cheesecake'
where id = 12 and nombre = 'Cheescake';

commit;

-- Para deshacerlo:
-- update public."Recetas" r set nombre = o.nombre, ingredientes = o.ingredientes, pasos = o.pasos
-- from public.recetas_originales o where o.id = r.id;
