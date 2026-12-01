-- QULUP admin challenge management: safe delete RPC
-- Applied to the connected QULUP production Supabase project on 2026-12-01.
-- A challenge is hard-deleted only when no progress, submissions, top-performance
-- records or reward-ledger entries reference it. Otherwise the admin should
-- deactivate it to preserve user and financial history.

CREATE OR REPLACE FUNCTION public.admin_delete_qulup_challenge(p_challenge_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_title text;
  v_progress integer := 0;
  v_submissions integer := 0;
  v_top integer := 0;
  v_ledger integer := 0;
BEGIN
  IF auth.uid() IS NULL
     OR NOT (public.current_user_is_admin() OR public.qulup_is_admin()) THEN
    RAISE EXCEPTION 'Only QULUP administrators can delete challenges'
      USING errcode = '42501';
  END IF;

  SELECT c.title INTO v_title
  FROM public.qulup_challenges AS c
  WHERE c.id = p_challenge_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Challenge not found' USING errcode = 'P0002';
  END IF;

  SELECT count(*) INTO v_progress
  FROM public.qulup_challenge_progress WHERE challenge_id = p_challenge_id;
  SELECT count(*) INTO v_submissions
  FROM public.qulup_challenge_submissions WHERE challenge_id = p_challenge_id;
  SELECT count(*) INTO v_top
  FROM public.qulup_challenge_top_performances WHERE challenge_id = p_challenge_id;
  SELECT count(*) INTO v_ledger
  FROM public.qulup_lari_ledger WHERE challenge_id = p_challenge_id;

  IF v_progress + v_submissions + v_top + v_ledger > 0 THEN
    RAISE EXCEPTION
      'Challenge has history (progress %, submissions %, top performances %, reward ledger %). Deactivate it instead of deleting.',
      v_progress, v_submissions, v_top, v_ledger
      USING errcode = '23503';
  END IF;

  DELETE FROM public.qulup_challenges WHERE id = p_challenge_id;
  RETURN jsonb_build_object('deleted', true, 'id', p_challenge_id, 'title', v_title);
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_delete_qulup_challenge(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_delete_qulup_challenge(uuid) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_qulup_challenge(uuid) TO authenticated;
