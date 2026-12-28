/* Registra o pedido no servidor da NovaByte antes de abrir o WhatsApp.
   Nenhuma chave secreta aqui: a verificação e a gravação acontecem na Edge Function. */
export const LEAD_ENDPOINT='https://vajlhodqxskozuxxlujv.supabase.co/functions/v1/novabyte-lead';

export async function saveLead({endpoint,fields,consent,captchaToken,honeypot='',requestKey,elapsedMs,page='/contato.html',fetchImpl=globalThis.fetch,signal}){
 if(endpoint!==LEAD_ENDPOINT)throw new Error('Configuração de registro indisponível.');
 if(honeypot)throw new Error('Envio recusado.');
 if(typeof captchaToken!=='string'||!captchaToken.trim()||captchaToken.length>2048)throw new Error('Verificação automática indisponível.');
 if(consent!==true)throw new Error('Aceite da Política de Privacidade ausente.');
 if(!fields||typeof fields.name!=='string'||fields.name.length<2||(!fields.email&&!fields.phone)||typeof fields.message!=='string'||fields.message.length<10)throw new Error('Confira os dados da solicitação.');
 const response=await fetchImpl(endpoint,{
  method:'POST',headers:{'Content-Type':'application/json',Accept:'application/json'},signal,
  body:JSON.stringify({fields,consent,captchaToken,botcheck:honeypot,requestKey,elapsedMs,page})
 });
 let result=null;
 try{result=await response.json()}catch{}
 if(!response.ok||result?.success!==true)throw new Error(result?.error||'Não foi possível registrar o pedido.');
 return true;
}
