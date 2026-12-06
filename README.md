# Recetario

Las recetas de casa, bien guardadas. App web hecha con **React 19 + Vite + Tailwind CSS 4**, con los datos y las fotos en **Supabase** y publicada en **Vercel**: https://recetas-nine-nu.vercel.app

## Qué hace

- Portada con la receta más reciente destacada y buscador por nombre **o ingrediente**.
- Ficha de receta con lista de ingredientes para ir marcando y pasos numerados.
- **Modo cocina**: un paso cada vez en grande, con la pantalla siempre encendida.
- Alta y edición de recetas, incluida la foto (se reduce automáticamente antes de subirla).
- Si Supabase no responde: reintentos automáticos, aviso con botón *Reintentar* y la última copia guardada en el navegador.
- Modo oscuro automático según el sistema.

## Usuarios

Cuentas con email y contraseña (Supabase Auth). Todo el mundo ve las recetas; para añadir hay que entrar, y solo el autor puede editar o borrar las suyas. Las reglas viven en Supabase, en [`supabase/`](supabase/):

1. `01_columnas.sql` — añade `user_id` y `autor_nombre` a `Recetas` (se puede ejecutar ya).
2. `02_seguridad.sql` — activa las reglas de acceso (RLS). Ejecutar cuando la web con usuarios esté publicada.
3. `03_asignar_recetas.sql` — asigna las recetas antiguas a tu cuenta.

En Supabase → Authentication → URL Configuration, la *Site URL* debe ser la de Vercel para que los enlaces de los correos funcionen.

## Desarrollo

```bash
npm install
npm run dev     # http://localhost:3000
npm run lint
npm run build
```

## Estructura

```
src/
  App.jsx              rutas (#/, #/nueva, #/receta/:id, #/receta/:id/editar)
  supabaseClient.js    conexión a Supabase
  lib/api.js           consultas con tiempo máximo, reintentos y caché local
  lib/texto.js         convierte el texto de ingredientes/pasos en listas
  hooks/               useRecetas (datos) y useRuta (navegación)
  pages/               Inicio, Receta, ModoCocina, FormReceta
  components/          piezas reutilizables (cabecera, avisos, iconos…)
```

Supabase usa la tabla `Recetas` (`id`, `nombre`, `ingredientes`, `pasos`, `imagen_url`) y el bucket público `imagen_recetas`.
