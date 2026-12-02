/* Adaptador de sessão Supabase para Buddy IA.
 * Não lê tokens do armazenamento demonstrativo nem aceita identidade por e-mail.
 * As páginas antigas permanecem demonstrativas até migração do login.
 */
(()=>{
  "use strict";
  let client;
  function init(){
    const api=window.supabase;
    const url=window.PB_SUPABASE_URL;
    const key=window.PB_SUPABASE_PUBLISHABLE_KEY;
    if(!api?.createClient||!url||!key) return null;
    if(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/i.test(url))return null;
    if(!client)client=api.createClient(url,key,{auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:false}});
    return client;
  }
  window.pbBuddySupabaseClient=()=>init();
  window.pbBuddyGetAccessToken=async()=>{
    const sb=init();
    if(!sb)return null;
    const {data,error}=await sb.auth.getSession();
    if(error||!data?.session?.access_token)return null;
    const {data:userInfo,error:userError}=await sb.auth.getUser();
    if(userError||!userInfo?.user?.id)return null;
    return data.session.access_token;
  };
  window.pbBuddyAuth={
    async signUp(email,password){const sb=init();if(!sb)throw Error("Configure o Supabase");return sb.auth.signUp({email,password})},
    async signIn(email,password){const sb=init();if(!sb)throw Error("Configure o Supabase");return sb.auth.signInWithPassword({email,password})},
    async signOut(){const sb=init();if(!sb)throw Error("Configure o Supabase");return sb.auth.signOut()}
  };
})();
