/* Avisos de agendamento da equipe. Este arquivo não guarda páginas: o site abre sempre na versão atual. */
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch{}
  e.waitUntil(Promise.all([
    registration.showNotification(d.ti||'G7 Barbearia',{body:d.tx||'A agenda mudou.',icon:'/g7/icon.png',badge:'/g7/aviso.png',tag:d.tag||'g7',renotify:true,requireInteraction:true,vibrate:[250,120,250,120,250],lang:'pt-BR',data:{u:/^#(painel|barbeiro)/.test(d.u||'')?d.u:'#barbeiro'}}),
    clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.forEach(c=>c.postMessage({g7:'agenda'})))]));
});
addEventListener('notificationclick',e=>{
  e.notification.close();const u=e.notification.data?.u||'#barbeiro',a=u.slice(1).split('-')[0];
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{
    const c=l.find(c=>new URL(c.url).pathname==='/g7/'&&new URL(c.url).hash.slice(1).split('-')[0]===a);
    if(c){c.postMessage({g7:'abre',u});return c.focus()}
    return clients.openWindow('/g7/'+u)}));
});
