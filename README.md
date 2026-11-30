# CASI · Lista de precios

Web interna de precios de CASI (Compañía Argentina de Seguridad Industrial).

- `index.html` — la aplicación, con login (email y contraseña).
- `publica.html` — lista de precios para clientes, sin login. Sólo muestra lo que se publica desde "Compartir y exportar".
- `config.js` — dirección del proyecto de Supabase y su clave pública.
- `supabase/schema.sql` — tablas, permisos y funciones de la base de datos.

## Usuarios

Sólo entran los emails cargados en la tabla `usuarios` de Supabase y que tengan cuenta creada en Supabase → Authentication.
La forma más simple de sumar a alguien: Authentication → Users → "Invite user" con su email, y agregar ese mismo email a la tabla `usuarios`.
La persona recibe un email, entra al link y elige su contraseña.

## Publicación

La web se publica con GitHub Pages desde la rama `main`.
