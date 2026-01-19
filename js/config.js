const SUPABASE_URL = 'https://yyxumnzwlkbwmvgmcqca.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Np8hxSnQOQx_Vamz_LFscQ_ljmNDW8V';

// The global 'supabase' object is provided by the CDN script
const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
