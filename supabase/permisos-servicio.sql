-- Permisos para la clave de servicio (la usa Claude desde la compu del dueño para editar la lista).
-- Los proyectos nuevos de Supabase no los dan solos. Correr una vez en SQL Editor.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
