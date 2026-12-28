/* Depoimentos: a seção fica oculta até existir pelo menos um depoimento real e autorizado
   em /assets/data/depoimentos.json. Formato de cada item:
   {"nome":"Maria Souza","empresa":"Loja X","texto":"...","autorizado":true,"autorizadoEm":"2027-01-10"}
   Só entram itens com autorizado === true e data de autorização. O texto é inserido como texto puro. */
(()=>{
 'use strict';
 const section=document.querySelector('[data-testimonials]');
 if(!section)return;
 const list=section.querySelector('[data-testimonials-list]');
 const ok=t=>t&&t.autorizado===true&&typeof t.autorizadoEm==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.autorizadoEm)&&typeof t.nome==='string'&&t.nome.trim()&&typeof t.texto==='string'&&t.texto.trim().length>=10;
 fetch('/assets/data/depoimentos.json?v=1',{cache:'no-cache'}).then(r=>r.ok?r.json():[]).then(items=>{
  const real=(Array.isArray(items)?items:[]).filter(ok).slice(0,6);
  if(!real.length)return;
  for(const t of real){
   const fig=document.createElement('figure');fig.className='nb-testimonial';
   const quote=document.createElement('blockquote');quote.textContent='“'+t.texto.trim()+'”';
   const cap=document.createElement('figcaption');const name=document.createElement('strong');name.textContent=t.nome.trim();cap.append(name);
   if(typeof t.empresa==='string'&&t.empresa.trim()){const co=document.createElement('span');co.textContent=t.empresa.trim();cap.append(co)}
   fig.append(quote,cap);list.append(fig);
  }
  section.hidden=false;
 }).catch(()=>{});
})();
