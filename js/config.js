/* Configuração do Supabase.
   Cole aqui a URL do projeto e a chave pública (anon / publishable).
   Essa chave PODE ficar no código: quem protege o banco são as regras (RLS) do supabase.sql.
   NUNCA coloque aqui a chave "service_role". */
const SUPABASE_URL = "https://dgbqvbybqrffhayoinlm.supabase.co/rest/v1/";
const SUPABASE_ANON_KEY = "sb_publishable_lkoD__TquZY6Scwpsw4Pjg_DXXpwUj7";

const sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
