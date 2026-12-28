-- Read-only check. Expected: 7 rows, rls = true and public_can_write = false on each.
select c.relname as table_name, c.relrowsecurity as rls,
  bool_or(has_table_privilege(r, c.oid, 'INSERT,UPDATE,DELETE,TRUNCATE')) as public_can_write
from pg_class c cross join unnest(array['anon','authenticated']) r
where c.relnamespace = 'public'::regnamespace and c.relkind = 'r' and c.relname like 'demo\_%'
group by 1, 2 order by 1;
