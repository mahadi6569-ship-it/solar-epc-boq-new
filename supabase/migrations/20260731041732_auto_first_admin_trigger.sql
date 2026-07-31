
/*
# Auto-assign first user as super_admin + profile trigger

1. Creates a trigger function that auto-creates a profile row when a new auth user signs up.
2. If this is the FIRST user in the system, assigns them 'super_admin' role automatically.
3. Otherwise assigns 'user' role (matching the frontend default).
4. Attaches the trigger to auth.users.
*/

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  user_count integer;
  assigned_role text;
BEGIN
  -- Count existing profiles
  SELECT count(*) INTO user_count FROM public.profiles;

  -- First user becomes super_admin, others become regular users
  IF user_count = 0 THEN
    assigned_role := 'super_admin';
  ELSE
    assigned_role := 'user';
  END IF;

  -- Insert profile
  INSERT INTO public.profiles (id, full_name, username, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', 'New User'),
    COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)),
    assigned_role
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

-- Drop existing trigger if any, then create
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
