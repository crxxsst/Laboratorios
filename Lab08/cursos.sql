-- Tabla de cursos para Supabase (ejecutar en SQL Editor si aún no existe)
create table if not exists public.cursos (
  id        bigint generated always as identity primary key,
  codigo    text    not null,
  nombre    text    not null,
  creditos  integer not null check (creditos >= 0)
);

-- Permitir leer/escribir con la clave anónima (igual que estudiantes)
alter table public.cursos enable row level security;
create policy "cursos_all" on public.cursos for all using (true) with check (true);
