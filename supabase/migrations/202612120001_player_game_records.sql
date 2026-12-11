-- POP! account-wide personal best records
-- Safe to run more than once. Existing public.scores ranking data is not modified.

CREATE TABLE IF NOT EXISTS public.player_game_records (
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  game_id text NOT NULL,
  record_key text NOT NULL,
  record_value numeric NOT NULL CHECK (record_value >= 0),
  better text NOT NULL CHECK (better IN ('max', 'min')),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT player_game_records_pkey PRIMARY KEY (user_id, game_id, record_key)
);

ALTER TABLE public.player_game_records ENABLE ROW LEVEL SECURITY;

DO $policies$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'player_game_records'
      AND policyname = 'player_game_records_select_own'
  ) THEN
    CREATE POLICY player_game_records_select_own
      ON public.player_game_records FOR SELECT TO authenticated
      USING (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'player_game_records'
      AND policyname = 'player_game_records_insert_own'
  ) THEN
    CREATE POLICY player_game_records_insert_own
      ON public.player_game_records FOR INSERT TO authenticated
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'player_game_records'
      AND policyname = 'player_game_records_update_own'
  ) THEN
    CREATE POLICY player_game_records_update_own
      ON public.player_game_records FOR UPDATE TO authenticated
      USING (auth.uid() = user_id)
      WITH CHECK (auth.uid() = user_id);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'player_game_records'
      AND policyname = 'player_game_records_delete_own'
  ) THEN
    CREATE POLICY player_game_records_delete_own
      ON public.player_game_records FOR DELETE TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END;
$policies$;

REVOKE ALL ON TABLE public.player_game_records FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.player_game_records TO authenticated;

CREATE OR REPLACE FUNCTION public.merge_player_game_records(p_records jsonb)
RETURNS SETOF public.player_game_records
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_item record;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  IF p_records IS NULL OR jsonb_typeof(p_records) <> 'array' THEN
    RAISE EXCEPTION 'p_records must be a JSON array';
  END IF;

  FOR v_item IN
    SELECT *
    FROM jsonb_to_recordset(p_records) AS x(
      game_id text,
      record_key text,
      record_value numeric,
      better text
    )
  LOOP
    IF v_item.game_id IS NULL OR length(v_item.game_id) = 0 OR length(v_item.game_id) > 80
       OR v_item.record_key IS NULL OR length(v_item.record_key) = 0 OR length(v_item.record_key) > 128
       OR v_item.record_value IS NULL OR v_item.record_value < 0
       OR v_item.better NOT IN ('max', 'min') THEN
      RAISE EXCEPTION 'Invalid record payload';
    END IF;

    INSERT INTO public.player_game_records AS existing
      (user_id, game_id, record_key, record_value, better, updated_at)
    VALUES
      (v_user_id, v_item.game_id, v_item.record_key, v_item.record_value, v_item.better, now())
    ON CONFLICT (user_id, game_id, record_key)
    DO UPDATE SET
      record_value = CASE
        WHEN existing.better = 'max' THEN greatest(existing.record_value, EXCLUDED.record_value)
        ELSE least(existing.record_value, EXCLUDED.record_value)
      END,
      updated_at = now()
    WHERE existing.better = EXCLUDED.better;
  END LOOP;

  RETURN QUERY
    SELECT r.*
    FROM public.player_game_records AS r
    WHERE r.user_id = v_user_id
    ORDER BY r.game_id, r.record_key;
END;
$function$;

REVOKE ALL ON FUNCTION public.merge_player_game_records(jsonb) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.merge_player_game_records(jsonb) FROM anon;
GRANT EXECUTE ON FUNCTION public.merge_player_game_records(jsonb) TO authenticated;
