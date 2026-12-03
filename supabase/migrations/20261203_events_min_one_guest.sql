-- Un événement n'exige plus qu'un seul invité (au lieu de 3)
-- À exécuter dans le SQL Editor de Supabase sur une base existante (schema.sql est déjà à jour).
CREATE OR REPLACE FUNCTION create_event(
  p_title TEXT,
  p_event_type TEXT,
  p_event_date TIMESTAMP WITH TIME ZONE,
  p_location TEXT,
  p_movie_id BIGINT,
  p_invitee_ids UUID[]
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  new_event_id UUID;
  invitees UUID[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentification requise';
  END IF;

  IF p_event_date <= now() THEN
    RAISE EXCEPTION 'La date de l''événement doit être dans le futur';
  END IF;

  -- Dédoublonnage et retrait du créateur de la liste des invités
  SELECT array_agg(DISTINCT i) INTO invitees
  FROM unnest(p_invitee_ids) AS i
  WHERE i IS NOT NULL AND i <> auth.uid();

  IF coalesce(array_length(invitees, 1), 0) < 1 THEN
    RAISE EXCEPTION 'Un événement doit avoir au moins 1 invité';
  END IF;

  INSERT INTO events (title, event_type, event_date, location, movie_id, created_by)
  VALUES (p_title, p_event_type, p_event_date, p_location, p_movie_id, auth.uid())
  RETURNING id INTO new_event_id;

  INSERT INTO event_invitations (event_id, invitee_id)
  SELECT new_event_id, unnest(invitees);

  RETURN new_event_id;
END;
$$;
