-- QULUP production permission fix, 2026-12-01
-- Safe table-level grants for requests that may reach PostgREST as anon.
-- RLS remains enabled. These tables intentionally have no anon SELECT policies,
-- so guest requests receive zero rows and cannot read user submissions/messages.

GRANT SELECT ON TABLE public.user_notifications TO anon;
GRANT SELECT ON TABLE public.submissions TO anon;
GRANT SELECT ON TABLE public.qulup_business_campaign_submissions TO anon;

-- Broadcast is intentionally callable only by authenticated users, with a
-- server-side admin check inside the SECURITY DEFINER function.
CREATE OR REPLACE FUNCTION public.admin_broadcast_site_notification(
  p_title text,
  p_message text
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_count integer := 0;
BEGIN
  IF auth.uid() IS NULL OR NOT public.current_user_is_admin() THEN
    RAISE EXCEPTION 'Only QULUP administrators can broadcast notifications'
      USING errcode = '42501';
  END IF;

  IF nullif(btrim(coalesce(p_title, '')), '') IS NULL
     OR nullif(btrim(coalesce(p_message, '')), '') IS NULL THEN
    RAISE EXCEPTION 'Notification title and message are required'
      USING errcode = '22023';
  END IF;

  INSERT INTO public.user_notifications (user_id, title, message)
  SELECT u.id, left(btrim(p_title), 200), left(btrim(p_message), 4000)
  FROM auth.users AS u
  WHERE u.deleted_at IS NULL;

  GET DIAGNOSTICS v_count = ROW_COUNT;
  RETURN v_count;
END;
$function$;

REVOKE ALL ON FUNCTION public.admin_broadcast_site_notification(text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.admin_broadcast_site_notification(text, text) FROM anon;
GRANT EXECUTE ON FUNCTION public.admin_broadcast_site_notification(text, text) TO authenticated;
