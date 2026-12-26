-- Gaia museum: door 836 and fixed artwork / signup cannot receive visitor messages.
-- Only the mural (8366) and spare wall (8368) participate in the existing moderated flow.
do $$
begin
  if not ut360_wall.exhibit('836') or ut360_wall.exhibit('8366') then
    raise exception 'Unexpected prior wall layout';
  end if;
  if exists (select 1 from ut360_wall.notes where wall='836' or wall like '836%') then
    raise exception 'Existing notes must be preserved before changing Gaia wall layout';
  end if;
end $$;
create or replace function ut360_wall.exhibit(p_wall text) returns boolean
language sql immutable strict set search_path='' as $$
  select (p_wall ~ '^[1-8]{3}$' and p_wall not in ('111','112','113','114','115','148','427','777','814','836')
        or p_wall ~ '^(111|112|113|114|115|148|427|777|814|836)[1-8]$')
    and p_wall not in ('732','877','7771','7777','7778','1481','1484','4271','116','117','861','866',
        '1121','123','1111','1116','1117','1118','1131','1132','1141','1145','1147','1151','1156',
        '8361','8362','8363','8364','8365','8367')
$$;
do $$
begin
 if ut360_wall.free_walls('836') is distinct from array['8366','8368']::text[] then
   raise exception 'Gaia mural eligibility did not match its layout';
 end if;
 if '836'=any(ut360_wall.free_walls('83')) then
   raise exception 'Gaia doorway still exposed as a message surface';
 end if;
end $$;
