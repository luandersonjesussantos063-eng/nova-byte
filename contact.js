import {sendContactEmail} from './contact-email.js?v=turnstile-20261109';
import {saveLead} from './contact-lead.js?v=20261228-leads';
/* O pedido é registrado no servidor da NovaByte quando o visitante prepara a mensagem.
   Se o registro falhar, o link do WhatsApp continua disponível. O e-mail é opcional e explícito. */
(()=>{
 'use strict';
 const form=document.querySelector('[data-contact-whatsapp]');
 if(form){
  const prepare=form.querySelector('[data-prepare-message]');
  const preview=form.querySelector('[data-contact-preview]');
  const link=form.querySelector('[data-whatsapp-message]');
  const emailButton=form.querySelector('[data-send-email]');
  const emailStatus=form.querySelector('[data-email-status]');
  const leadStatus=form.querySelector('[data-lead-status]');
  const emailInput=form.querySelector('#contact-email');
  const phoneInput=form.querySelector('#contact-phone');
  const consentInput=form.querySelector('[data-contact-consent]');
  const config=window.NovaByteContactConfig;
  const emailEnabled=config?.emailEnabled===true&&Boolean(config.endpoint&&config.turnstileSitekey);
  const leadEnabled=config?.leadEnabled===true&&Boolean(config.leadEndpoint&&config.turnstileSitekey);
  const startedAt=Date.now();
  if(leadEnabled){
   // Textos que só valem quando o pedido é gravado no servidor.
   for(const el of form.querySelectorAll('[data-lead-note],[data-lead-text]'))el.textContent=el.dataset.leadNote||el.dataset.leadText;
  }
  if(emailEnabled){
   emailButton.hidden=false;
   emailButton.disabled=false;
   document.querySelector('[data-contact-intro]').textContent='Conte o que você precisa e escolha enviar por e-mail ou conversar pelo WhatsApp.';
   document.querySelector('.contact-notice').hidden=true;
  }
  let widgetId;
  let requestKey=crypto.randomUUID();
  if(emailEnabled||leadEnabled){
   const script=document.createElement('script');
   script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
   script.async=true;script.defer=true;
   const unavailable=text=>{const out=leadEnabled?leadStatus:emailStatus;out.hidden=false;out.textContent=text};
   script.addEventListener('load',()=>{
    try{widgetId=window.turnstile.render('#contact-captcha',{
     sitekey:config.turnstileSitekey,action:'contact',language:'pt',theme:'auto',size:'flexible'
    });}catch{unavailable('Verificação temporariamente indisponível. Você ainda pode continuar pelo WhatsApp.');}
   });
   script.addEventListener('error',()=>unavailable('Não foi possível carregar a verificação automática. Você ainda pode continuar pelo WhatsApp.'));
   document.head.append(script);
  }
  const value=id=>form.querySelector('#'+id).value.trim();
  const captcha=()=>form.querySelector('[name="cf-turnstile-response"]')?.value||'';
  const honeypotValue=()=>form.querySelector('[name="botcheck"]')?.value||'';
  const resetCaptcha=()=>{if(widgetId!==undefined&&window.turnstile)try{window.turnstile.reset(widgetId)}catch{}};
  const waitCaptcha=async(ms=6000)=>{const end=Date.now()+ms;while(!captcha()&&Date.now()<end)await new Promise(r=>setTimeout(r,250));return captcha()};
  const phoneDigits=v=>{let d=v.replace(/\D/g,'');if(d.startsWith('55')&&d.length>=12)d=d.slice(2);return d};
  /* Exige e-mail ou WhatsApp, e WhatsApp com DDD quando informado. */
  function checkReach(){
   emailInput.setCustomValidity('');phoneInput.setCustomValidity('');
   if(!emailInput.value.trim()&&!phoneInput.value.trim())emailInput.setCustomValidity('Informe um e-mail ou um WhatsApp para retorno.');
   else if(phoneInput.value.trim()){const n=phoneDigits(phoneInput.value).length;if(n<10||n>11)phoneInput.setCustomValidity('Informe o WhatsApp com DDD, por exemplo (65) 99999-9999.');}
  }
  const fieldsNow=()=>({name:value('contact-name'),email:value('contact-email'),phone:value('contact-phone'),service:value('contact-service'),message:value('contact-message')});
  let lastSend=0;
  emailButton.addEventListener('click',async()=>{
   if(!emailEnabled)return;
   emailStatus.hidden=false;
   const captchaToken=captcha(),honeypot=honeypotValue();
   if(honeypot||!captchaToken){emailStatus.textContent='A verificação é automática. Aguarde um instante antes de enviar. Se ela não carregar, você pode continuar pelo WhatsApp.';return;}
   if(Date.now()-lastSend<30000){emailStatus.textContent='Aguarde alguns segundos antes de enviar outra solicitação.';return;}
   emailInput.required=true;
   checkReach();
   const valid=form.reportValidity();
   emailInput.required=false;
   if(!valid)return;
   emailButton.disabled=true;prepare.disabled=true;
   emailStatus.dataset.state='pending';
   emailStatus.textContent='Enviando sua solicitação…';
   const controller=new AbortController();
   const timeout=setTimeout(()=>controller.abort(),15000);
   try{
    await sendContactEmail({endpoint:config.endpoint,captchaToken,honeypot,requestKey,signal:controller.signal,fields:fieldsNow()});
    lastSend=Date.now();requestKey=crypto.randomUUID();
    emailStatus.dataset.state='success';
    emailStatus.textContent='Solicitação recebida pelo serviço de envio. Obrigado! A NovaByte responderá pelo contato informado.';
   }catch{
    emailStatus.dataset.state='error';
    emailStatus.textContent='Não foi possível confirmar o envio por e-mail. Seus dados continuam aqui. Use “Preparar mensagem para o WhatsApp” para continuar.';
   }finally{
    clearTimeout(timeout);resetCaptcha();emailButton.disabled=false;prepare.disabled=false;
    emailStatus.focus();
   }
  });
  const resetPreview=()=>{preview.hidden=true;link.removeAttribute('href')};
  form.addEventListener('input',event=>{if(event.target===emailInput||event.target===phoneInput)checkReach();resetPreview()});
  form.addEventListener('change',resetPreview);
  let saving=false;
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   if(saving)return;
   checkReach();
   if(!form.reportValidity())return;
   const fields=fieldsNow();
   const lines=['Olá, NovaByte! Quero conversar sobre um projeto.','',
    'Nome: '+fields.name,'Serviço: '+fields.service];
   if(fields.email)lines.push('E-mail: '+fields.email);
   if(fields.phone)lines.push('WhatsApp: '+fields.phone);
   lines.push('','Meu projeto:',fields.message);
   const message=lines.join('\n');
   form.querySelector('[data-message-preview]').textContent=message;
   const whatsapp='https://wa.me/5531983771576?text='+encodeURIComponent(message);
   if(leadEnabled){
    saving=true;prepare.disabled=true;emailButton.disabled=true;
    leadStatus.hidden=false;leadStatus.dataset.state='pending';leadStatus.textContent='Registrando seu pedido…';
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),15000);
    try{
     const captchaToken=await waitCaptcha();
     await saveLead({endpoint:config.leadEndpoint,fields,consent:consentInput.checked,captchaToken,honeypot:honeypotValue(),requestKey,elapsedMs:Date.now()-startedAt,signal:controller.signal});
     requestKey=crypto.randomUUID();
     leadStatus.dataset.state='success';
     leadStatus.textContent='Pedido registrado. Agora abra o WhatsApp e envie a mensagem para falar com a NovaByte.';
    }catch{
     leadStatus.dataset.state='error';
     leadStatus.textContent='Não conseguimos registrar o pedido agora, mas você pode continuar pelo WhatsApp abaixo. Seus dados continuam na página.';
    }finally{
     clearTimeout(timeout);resetCaptcha();saving=false;prepare.disabled=false;if(emailEnabled)emailButton.disabled=false;
    }
   }
   link.href=whatsapp;
   preview.hidden=false;
   form.querySelector('#preview-title').focus();
  });
  checkReach();
  prepare.disabled=false;
 }
 const button=document.querySelector('[data-load-map]');
 button?.addEventListener('click',()=>{
  const container=document.querySelector('[data-map-container]');
  const frame=document.createElement('iframe');
  frame.title='Localização da NovaByte Soluções no Google Maps';
  const status=document.querySelector('[data-map-status]');
  status.textContent='Carregando mapa do Google… Se ele não aparecer, use “Abrir no Google Maps”.';
  frame.addEventListener('load',()=>{status.textContent='Mapa do Google carregado. Você também pode usar o link “Abrir no Google Maps”.'});
  frame.src=button.dataset.mapSrc;
  frame.loading='lazy';
  frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.allowFullscreen=true;
  container.replaceChildren(frame);
  container.classList.add('is-loaded');
 });
})();
