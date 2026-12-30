/* Avisos de agendamento da equipe. Este arquivo não guarda páginas: o site abre sempre na versão atual. */
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(clients.claim()));
const FORTE=[900,150,900,150,1200],NORMAL=[300],espera=ms=>new Promise(r=>setTimeout(r,ms));
/* Agendamento novo chama três vezes, com vibração longa. Cancelado e remarcado chamam uma vez.
   O celular pode ignorar o desenho da vibração (iPhone e Android novo ignoram), mas a repetição ele respeita. */
const mostra=async d=>{
  const novo=/^(Novo agendamento|Aviso de teste)/.test(d.ti||''),tag=d.tag||'g7',n=Date.now()+Math.random();
  const o={body:d.tx||'A agenda mudou.',icon:'/g7/icon.png',badge:'/g7/aviso.png',tag,renotify:true,requireInteraction:true,vibrate:novo?FORTE:NORMAL,lang:'pt-BR',data:{n,u:/^#(painel|barbeiro)/.test(d.u||'')?d.u:'#barbeiro'}};
  await registration.showNotification(d.ti||'G7 Barbearia',o);
  for(let i=0;novo&&i<2;i++){
    await espera(3500);
    /* Para se a pessoa já abriu ou dispensou, ou se outro aviso do mesmo horário chegou depois. */
    const l=await registration.getNotifications({tag}).catch(()=>[]);
    if(!l.some(x=>x.data?.n===n))return;
    await registration.showNotification(d.ti,o);
  }
};
addEventListener('push',e=>{
  let d={};try{d=e.data.json()}catch{}
  e.waitUntil(Promise.all([mostra(d),
    clients.matchAll({type:'window',includeUncontrolled:true}).then(l=>l.forEach(c=>c.postMessage({g7:'agenda'})))]));
});
/* Teste do aviso de cancelamento, pedido pela própria tela de ajustes. */
addEventListener('message',e=>{if(e.data?.g7==='teste-canc')e.waitUntil(mostra({ti:'Horário cancelado',tx:'Este é um teste. Nenhum horário foi cancelado.',tag:'g7-teste-canc',u:e.data.u}))});
addEventListener('notificationclick',e=>{
  e.notification.close();const u=e.notification.data?.u||'#barbeiro',a=u.slice(1).split('-')[0];
  e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async l=>{
    const c=l.find(c=>new URL(c.url).pathname==='/g7/'&&new URL(c.url).hash.slice(1).split('-')[0]===a);
    if(c){c.postMessage({g7:'abre',u});return c.focus()}
    return clients.openWindow('/g7/'+u)}));
});
