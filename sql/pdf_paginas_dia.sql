-- Páginas leídas por día (filtro por fechas en Estadísticas personales).
-- Ejecutar una vez en el SQL Editor de Supabase (es re-ejecutable). Sin esto el filtro funciona solo con lo guardado en cada dispositivo.
create table if not exists public.pdf_paginas_dia (
    user_id uuid  not null default auth.uid() references auth.users(id) on delete cascade,
    dia     date  not null,
    file_id text  not null,
    titulo  text,
    paginas int[] not null default '{}',
    primary key (user_id, dia, file_id)
);
alter table public.pdf_paginas_dia enable row level security;
drop policy if exists pdf_paginas_dia_own on public.pdf_paginas_dia;
create policy pdf_paginas_dia_own on public.pdf_paginas_dia for all to authenticated
    using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.pdf_paginas_dia from anon;
grant select, insert, update, delete on public.pdf_paginas_dia to authenticated;

select tablename, rowsecurity from pg_tables where schemaname = 'public' and tablename = 'pdf_paginas_dia';
