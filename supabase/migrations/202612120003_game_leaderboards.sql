-- POP! public per-game leaderboards.
-- Rankings are based on the existing account-wide best records.
-- No existing score, profile, or record rows are modified.

CREATE OR REPLACE FUNCTION public.get_game_leaderboard(
  p_game_id text,
  p_offset integer DEFAULT 0,
  p_limit integer DEFAULT 50
)
RETURNS TABLE (
  rank bigint,
  username text,
  avatar_url text,
  record_value numeric,
  updated_at timestamptz,
  is_me boolean
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_record_key text;
  v_better text;
  v_offset integer := greatest(coalesce(p_offset, 0), 0);
  v_limit integer := least(greatest(coalesce(p_limit, 50), 1), 50);
BEGIN
  CASE p_game_id
    WHEN '2048puzzle' THEN
      v_record_key := '2048puzzle_best_score_v1'; v_better := 'max';
    WHEN 'animal-slide-5x5' THEN
      v_record_key := 'animal-slide-5x5_best_sec_v1'; v_better := 'min';
    WHEN 'beer-pour' THEN
      v_record_key := 'beer_pour_best_streak_v1'; v_better := 'max';
    WHEN 'chicken-dice' THEN
      v_record_key := 'chicken-dice_peak_bank_v1'; v_better := 'max';
    WHEN 'just-slash' THEN
      v_record_key := 'just_slash_best_distance_v1'; v_better := 'max';
    WHEN 'snake-game' THEN
      v_record_key := 'snake_game_best_streak_v1'; v_better := 'max';
    WHEN 'swing-hero' THEN
      v_record_key := 'swing-hero_best_streak_v1'; v_better := 'max';
    ELSE
      RAISE EXCEPTION 'UNSUPPORTED_GAME';
  END CASE;

  IF v_offset > 1000000 THEN
    RAISE EXCEPTION 'RANK_OFFSET_TOO_LARGE';
  END IF;

  RETURN QUERY
  WITH ranked AS (
    SELECT
      row_number() OVER (
        ORDER BY
          CASE WHEN v_better = 'max' THEN r.record_value END DESC NULLS LAST,
          CASE WHEN v_better = 'min' THEN r.record_value END ASC NULLS LAST,
          r.user_id ASC
      ) AS position,
      p.username::text AS player_name,
      p.avatar_url::text AS player_avatar,
      r.record_value AS player_value,
      r.updated_at AS record_updated_at,
      r.user_id
    FROM public.player_game_records AS r
    INNER JOIN public.profiles AS p ON p.id = r.user_id
    WHERE r.game_id = p_game_id
      AND r.record_key = v_record_key
      AND r.better = v_better
      AND r.record_value > 0
  )
  SELECT
    ranked.position,
    ranked.player_name,
    ranked.player_avatar,
    ranked.player_value,
    ranked.record_updated_at,
    ranked.user_id = auth.uid()
  FROM ranked
  ORDER BY ranked.position
  OFFSET v_offset
  LIMIT v_limit;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_my_game_rank(p_game_id text)
RETURNS bigint
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id uuid := auth.uid();
  v_record_key text;
  v_better text;
  v_value numeric;
  v_position bigint;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN NULL;
  END IF;

  CASE p_game_id
    WHEN '2048puzzle' THEN
      v_record_key := '2048puzzle_best_score_v1'; v_better := 'max';
    WHEN 'animal-slide-5x5' THEN
      v_record_key := 'animal-slide-5x5_best_sec_v1'; v_better := 'min';
    WHEN 'beer-pour' THEN
      v_record_key := 'beer_pour_best_streak_v1'; v_better := 'max';
    WHEN 'chicken-dice' THEN
      v_record_key := 'chicken-dice_peak_bank_v1'; v_better := 'max';
    WHEN 'just-slash' THEN
      v_record_key := 'just_slash_best_distance_v1'; v_better := 'max';
    WHEN 'snake-game' THEN
      v_record_key := 'snake_game_best_streak_v1'; v_better := 'max';
    WHEN 'swing-hero' THEN
      v_record_key := 'swing-hero_best_streak_v1'; v_better := 'max';
    ELSE
      RAISE EXCEPTION 'UNSUPPORTED_GAME';
  END CASE;

  SELECT r.record_value
    INTO v_value
    FROM public.player_game_records AS r
   WHERE r.user_id = v_user_id
     AND r.game_id = p_game_id
     AND r.record_key = v_record_key
     AND r.better = v_better
     AND r.record_value > 0;

  IF v_value IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT count(*) + 1
    INTO v_position
    FROM public.player_game_records AS r
    INNER JOIN public.profiles AS p ON p.id = r.user_id
   WHERE r.game_id = p_game_id
     AND r.record_key = v_record_key
     AND r.better = v_better
     AND r.record_value > 0
     AND (
       (v_better = 'max' AND r.record_value > v_value)
       OR (v_better = 'min' AND r.record_value < v_value)
       OR (r.record_value = v_value AND r.user_id < v_user_id)
     );

  RETURN v_position;
END;
$function$;

REVOKE ALL ON FUNCTION public.get_game_leaderboard(text, integer, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_game_leaderboard(text, integer, integer) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_game_leaderboard(text, integer, integer) TO anon, authenticated;

REVOKE ALL ON FUNCTION public.get_my_game_rank(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_game_rank(text) TO authenticated;
