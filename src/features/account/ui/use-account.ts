import type { Session } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';

import { supabase } from '@/lib/supabase';

import { createAuth } from '../data/auth';

export const auth = createAuth(supabase);

/** The logged-in session (null when logged out), and whether it is still loading. */
export function useAccount(): { session: Session | null; loading: boolean } {
  const [state, setState] = useState<{ session: Session | null; loading: boolean }>({
    session: null,
    loading: auth.isConfigured,
  });

  useEffect(() => {
    let active = true;
    auth.getSession().then((session) => {
      if (active) setState({ session, loading: false });
    });
    const unsubscribe = auth.onChange((session) => setState({ session, loading: false }));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return state;
}
