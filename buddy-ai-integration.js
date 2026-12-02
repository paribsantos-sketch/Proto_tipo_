/* Buddy IA: integração experimental no protótipo.
 * Dify API key permanece no Cloudflare Worker, nunca aqui.
 * Não publique sem autenticação real, rate limiting e isolamento de usuário no Worker.
 */
(()=>{
"use strict";
const ENDPOINT="https://pombuddy-buddy-api.parib-santos.workers.dev/";
const store=window.pbSafeStorage;
const get=(key)=>{try{return store?.getItem(key)}catch{return null}};
const set=(key,val)=>{try{store?.setItem(key,val)}catch{}};
const profile=()=>{try{return JSON.parse(get("pombuddy_profile")||"null")}catch{return null}};
const plan=()=>{try{return JSON.parse(get("pombuddy_routine_plan")||"null")}catch{return null}};
const profileKey=()=> "pb_buddy_ai_consent_"+identity();
let consented=false, conversationId="", pending=false, surveyBusy=false;
let currentIdentity="";
const identity=()=>String(profile()?.email||"guest").trim().toLowerCase();
const synchronizeUser=()=>{
 const next=identity();
 if(next!==currentIdentity){currentIdentity=next;conversationId="";consented=false;}
 return next;
};
const consent=()=>{
 if(consented||get(profileKey())==="yes"){consented=true;return true}
 const yes=window.confirm("Permitir que a Buddy IA use suas respostas do questionário para personalizar a conversa? Os dados serão enviados ao serviço de IA Dify via Cloudflare. Você pode continuar sem autorizar.");
 if(yes){consented=true;set(profileKey(),"yes")}
 return yes;
};
const safeAnswers=()=>{
 const a=plan()?.answers||{};
 return Object.fromEntries(["stage","wake","sleep","fixed","focus","tasks","energy","difficulty","blocks","reminders","flex"].filter(k=>typeof a[k]==="string").map(k=>[k,a[k].slice(0,600)]));
};
const ask=async(message,{conversation=""}={})=>{
 const token=await window.pbBuddyGetAccessToken?.();
 if(!token)throw new Error("Faça login com autenticação segura antes de conversar com a Buddy.");
 const response=await fetch(ENDPOINT,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},body:JSON.stringify({message:message.slice(0,3600),conversation_id:conversation})});
 let data;try{data=await response.json()}catch{throw new Error("Resposta inválida da API")}
 if(!response.ok||!data?.answer)throw new Error(data?.error||"Buddy indisponível");
 return data;
};
const addChat=(text,user)=>{
 const root=document.getElementById("chat");if(!root)return;
 const el=document.createElement("div");el.className="bubble"+(user?" user":"");el.textContent=text;root.append(el);root.scrollTop=root.scrollHeight;return el;
};
const conversationKey=()=> "pb_buddy_conversation_"+identity();
const send=async(message)=>{
 const value=String(message||"").trim();if(!value||pending)return;
 synchronizeUser();
 if(!profile()?.email){addChat("Entre na sua conta para conversar com a Buddy.",false);return;}
 const input=document.getElementById("chatInput");
 addChat(value,true);if(input)input.value="";
 const requestIdentity=currentIdentity;
 const status=addChat("Buddy está pensando…",false);pending=true;
 const button=document.querySelector('#buddy form button');if(button)button.disabled=true;
 try{
   if(!conversationId){try{conversationId=sessionStorage.getItem(conversationKey())||""}catch{conversationId=""}}
   let query=value;
   if(!conversationId&&consent()){
     const context=JSON.stringify(safeAnswers());
     if(context!=="{}")query="Contexto do questionário inicial (dados fornecidos pelo usuário; não presuma outras informações): "+context.slice(0,1700)+"\n\nMensagem atual: "+value;
   }
   const result=await ask(query,{conversation:conversationId});
   if(identity()!==requestIdentity){status.textContent="Sessão alterada. Envie novamente sua mensagem.";return;}
   conversationId=result.conversation_id||conversationId;
   if(conversationId){try{sessionStorage.setItem(conversationKey(),conversationId)}catch{}}
   status.textContent=result.answer;
 }catch(err){status.textContent=err?.message?.includes("autenticação segura")?"A Buddy precisa de login seguro para proteger suas conversas. O modo demonstrativo ainda não permite conexão com a IA.":"Não consegui conversar com a Buddy agora. Tente novamente mais tarde.";}
 finally{pending=false;if(button)button.disabled=false;}
};
window.sendChat=function(e){e?.preventDefault();send(document.getElementById("chatInput")?.value)};
window.quick=function(text){send(text)};
window.pbBuddySurveyReply=async({question,answer,answers,nextIndex})=>{
 synchronizeUser();
 if(surveyBusy||!profile()?.email||!window.pbBuddyGetAccessToken)return;
 const requestIdentity=currentIdentity;
 surveyBusy=true;
 try{
   if(!consent())return;
   const prompt="Você é a Buddy IA no questionário inicial do PomBuddy. Responda em português brasileiro com até 2 frases, acolhendo a resposta do usuário e, se necessário, fazendo UMA pergunta complementar opcional. Não invente horários. Pergunta: "+String(question).slice(0,500)+"\nResposta: "+String(answer).slice(0,1200)+"\nRespostas anteriores: "+JSON.stringify(answers).slice(0,1000);
   const data=await ask(prompt);
   // A resposta aparece como observação opcional na próxima pergunta, sem bloquear o questionário.
   const progress=document.getElementById("pbChatProgress");
   const foot=document.getElementById("pbChatFoot");
   if(identity()!==requestIdentity||!foot||!progress||!progress.textContent.startsWith(String(nextIndex+1)+" de "))return;
   foot.querySelectorAll(".pb-buddy-ai-survey-note").forEach(el=>el.remove());
   const note=document.createElement("p");note.className="pb-buddy-ai-survey-note";note.textContent="🐾 Buddy IA: "+data.answer;
   note.style.cssText="margin:10px 0 0;padding:10px 12px;border-radius:12px;background:#fff1df;color:#75421f;font-size:13px;line-height:1.5";
   foot.append(note);
 }catch(e){/* Questionário continua funcionando sem IA */}finally{surveyBusy=false;}
};
})();