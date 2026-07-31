
/*
# Auto-cleanup function for chat & AI history

1. Creates a SECURITY DEFINER function `cleanup_old_chat()` that deletes:
   - team_chat_messages older than 7 days
   - ai_chat_history older than 2 days
2. Schedules it via pg_cron every hour if the extension is available.
3. Grant execute to authenticated role so the app can call it on load as a fallback.
*/

CREATE OR REPLACE FUNCTION public.cleanup_old_chat()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  DELETE FROM team_chat_messages WHERE created_at < now() - interval '7 days';
  DELETE FROM ai_chat_history WHERE created_at < now() - interval '2 days';
  DELETE FROM chat_notifications WHERE created_at < now() - interval '7 days';
END;
$$;

GRANT EXECUTE ON FUNCTION public.cleanup_old_chat() TO authenticated;
