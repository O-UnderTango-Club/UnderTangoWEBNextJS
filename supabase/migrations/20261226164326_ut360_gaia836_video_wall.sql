-- Gaia room 8368 now projects the teacher's supplied video; preserve the mural at 8366.
do $$
begin
 if exists (select 1 from ut360_wall.notes where wall='8368') then
  raise exception 'Existing mural note must be preserved';
 end if;
end $$;
create or replace function ut360_wall.exhibit(p_wall text) returns boolean
language sql immutable strict set search_path='' as $$
  select (p_wall ~ '^[1-8]{3}$' and p_wall not in ('111','112','113','114','115','148','427','777','814','836')
        or p_wall ~ '^(111|112|113|114|115|148|427|777|814|836)[1-8]$')
    and p_wall not in ('732','877','7771','7777','7778','1481','1484','4271','116','117','861','866',
        '1121','123','1111','1116','1117','1118','1131','1132','1141','1145','1147','1151','1156',
        '8361','8362','8363','8364','8365','8367','8368')
$$;
do $$
begin
 if ut360_wall.free_walls('836') is distinct from array['8366']::text[] then
  raise exception 'Gaia video occupied wall does not match room layout';
 end if;
end $$;
