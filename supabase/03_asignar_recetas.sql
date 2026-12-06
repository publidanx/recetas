-- PASO 3 · Las recetas que ya existían no tienen autor, así que nadie podría editarlas.
-- Después de crear tu cuenta en la web, cambia los dos valores de abajo y ejecútalo.

update public."Recetas"
set
  user_id = (select id from auth.users where email = 'TU_EMAIL_AQUI'),
  autor_nombre = 'TU_NOMBRE_AQUI'
where user_id is null;
