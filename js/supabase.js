// ===== Supabase Client =====
import { createClient } from 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

const SUPABASE_URL = 'https://dqnkrbdscezwcizcgxnj.supabase.co';
const SUPABASE_KEY = 'sb_publishable_iSYK3935Jz05pWK0Gu-X0g_ipFadyb5';

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
