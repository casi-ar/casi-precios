-- Permisos de acceso (los proyectos nuevos de Supabase no los dan solos).
-- Las reglas RLS siguen decidiendo QUIÉN ve qué: sólo los emails de "usuarios".
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.productos, public.fuentes, public.actualizaciones, public.config, public.publico to authenticated;
grant select on public.usuarios to authenticated;
grant select on public.publico to anon;
select 'permisos listos' as resultado;
