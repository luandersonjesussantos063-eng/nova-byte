/* Product and collection pages use the same public catalogue as the storefront.
   Transactional prices, eligibility and payment stay on the existing server. */
await Promise.resolve(window.kaiaCatalogReady);
const presentation=window.KaiaCatalogPresentation;
const products=window.KAIA_CATALOG||[];
const money=n=>Number(n||0).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
let eligible=null;
try{
 const response=await fetch('/api/kaia/comercial/catalogo',{cache:'no-store',signal:AbortSignal.timeout(8000)});
 if(response.ok)eligible=new Map(((await response.json()).products||[]).map(p=>[p.sku,p.priceCents]));
}catch{}
const canBuy=p=>eligible instanceof Map&&p.sku&&p.available&&eligible.get(p.sku)===Math.round(p.price*100);
const assistedSkus=new Set(['KG-MIS-PERFSER-ORI-80ML','KG-ABI-COL-EYE-JER-90G']);
const purchaseStatus=p=>{
 if(!p.sku||!p.available)return 'preorder';
 if(!(eligible instanceof Map))return 'unknown';
 if(eligible.has(p.sku))return canBuy(p)?'ready':'unknown';
 return assistedSkus.has(p.sku)?'assisted':'preorder';
};
const labels={ready:'Pronta entrega',assisted:'Em estoque · compra pelo WhatsApp',preorder:'Sob encomenda',unknown:'Disponibilidade não confirmada'};
const imageUrls=p=>[...new Set((p.images||[]).flatMap(src=>{
 if(!src||/photo-pending|placeholder/i.test(src))return [];
 try{
  const url=new URL(src,location.origin);
  return url.protocol==='https:'||url.origin===location.origin?[url.href]:[];
 }catch{return [];}
}))];
for(const card of document.querySelectorAll('article.item[data-product-id]')){
 const p=products.find(p=>String(p.id)===card.dataset.productId);
 if(!p||!presentation.hasPhoto(p)){card.hidden=true;continue;}
 const h3=card.querySelector('h3');if(h3)h3.textContent=p.name;
 const brand=card.querySelector('.brand-name');if(brand)brand.textContent=p.brand;
 const price=card.querySelector('.landing-price');if(price)price.textContent=money(p.price);
 const stock=card.querySelector('.landing-stock');if(stock)stock.textContent=labels[purchaseStatus(p)];
 const [photo]=imageUrls(p);
 if(photo){const img=document.createElement('img');img.src=photo;img.alt=p.name;img.loading='lazy';card.querySelector('img,.photo-none')?.replaceWith(img);}
}
const article=document.querySelector('article.product-detail[data-product-id]');
if(article){
 const structuredScripts='script[type="application/ld+json"],script[data-kaia-product]';
 const product=products.find(p=>String(p.id)===article.dataset.productId);
 const buy=document.getElementById('landingBuy'),notice=document.getElementById('landingAvailability');
 if(!product||!presentation.hasPhoto(product)){
  document.title='Produto indisponível | Kaia Glow';
  document.querySelector('meta[name=robots]')?.setAttribute('content','noindex,follow');
  article.replaceChildren();
  const title=document.createElement('h1');title.textContent='Este produto não está disponível na vitrine.';
  const link=document.createElement('a');link.className='button';link.href='/';link.textContent='Conhecer outros produtos';article.append(title,link);
  document.querySelectorAll(structuredScripts).forEach(s=>s.remove());
 }else{
  presentation.normalize(product);
  article.querySelector('h1').textContent=product.name;document.title=product.name+' | Kaia Glow';
  article.querySelector('.details .intro').textContent=presentation.brief(product);
  document.getElementById('landingPrice').textContent=money(product.price);
  const description=article.nextElementSibling?.querySelector('p');if(description)description.textContent=product.description;
  article.querySelector('.eyebrow').textContent=product.brand+' · '+product.category;
  const photos=imageUrls(product),[photo]=photos;
  if(photo){const img=document.createElement('img');img.src=photo;img.alt=product.name;img.fetchPriority='high';article.querySelector('.visual').replaceChildren(img);}
  const status=purchaseStatus(product),available=status==='ready',assisted=status==='assisted';
  buy.textContent=available?'Adicionar à sacola':assisted?'Comprar pelo WhatsApp':status==='preorder'?'Solicitar encomenda':'Ver opções na loja';
  const destination=new URL('/',location.origin);destination.hash='produto-'+product.id;
  if(available)destination.searchParams.set('adicionar',product.id);
  buy.href=assisted?'https://wa.me/5511965677152?text='+encodeURIComponent('Olá! Vim pelo site da Kaia Glow e quero comprar '+product.name+'. Podem me orientar sobre entrega e pagamento?'):destination.pathname+destination.search+destination.hash;
  if(assisted){buy.target='_blank';buy.rel='noopener noreferrer';}
  if(available&&product.variants?.length===1&&product.variants[0].available){
   const status=document.createElement('p');status.className='kg-direct-cart-status';status.setAttribute('role','status');buy.after(status);
   const cartLink=document.createElement('a');cartLink.className='button secondary';cartLink.href='/?sacola=1';cartLink.textContent='Ver sacola';cartLink.hidden=true;status.after(cartLink);
   buy.addEventListener('click',event=>{
    if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
    try{const key='kaia-essential-checkout-cart-v1';const old=JSON.parse(localStorage.getItem(key)||'null');const now=Date.now();
     const items=old&&Array.isArray(old.items)&&Number.isFinite(old.at)&&old.at<=now+60000&&now-old.at<=7*86400000?old.items.slice(0,20):[];
     const variant=product.variants[0],row=items.find(x=>String(x.id)===String(product.id)&&String(x.variantId)===String(variant.id));
     if(row)row.qty=Math.min(10,Math.max(0,Number(row.qty)||0)+1);else{if(items.length>=20)return;items.push({id:product.id,variantId:variant.id,qty:1});}
     localStorage.setItem(key,JSON.stringify({at:now,items}));event.preventDefault();status.textContent='Produto adicionado à sacola.';cartLink.hidden=false;
    }catch{/* fall back to existing storefront purchase link */}
   });
  }
  window.KaiaProductExtras?.mount(article.querySelector('.details'),product,{quote:available});
  notice.textContent=available?'Pronta entrega. Consulte o frete pelo CEP na sacola. O pagamento é processado pelo Mercado Pago.':assisted?'Em estoque. A compra é finalizada pela equipe no WhatsApp enquanto o frete do checkout online é configurado.':status==='preorder'?'Sob encomenda, sem pagamento antecipado. Previsão de disponibilização em até 7 dias corridos, sujeita à confirmação da loja. O transporte será combinado separadamente.':'Consulte a disponibilidade na loja. Confira o endereço, o frete e o total antes de pagar.';
  const metaDescription=product.name.length<=95?'Conheça '+product.name+' na Kaia Glow. Veja preço e opções de entrega.':'Veja a apresentação, o preço e as opções de entrega deste produto na Kaia Glow.';
  for(const [selector,value] of [['meta[name=description]',metaDescription],['meta[property="og:title"]',document.title],['meta[property="og:description"]',metaDescription]])document.querySelector(selector)?.setAttribute('content',value);
  if(photo)document.querySelector('meta[property="og:image"]')?.setAttribute('content',photo);
  for(const script of document.querySelectorAll(structuredScripts)){
   try{
    const schemas=JSON.parse(script.textContent);
    for(const schema of Array.isArray(schemas)?schemas:[schemas]){
     if(schema['@type']==='Product'){
      schema.name=product.name;schema.description=product.description;schema.brand={"@type":"Brand",name:product.brand};
      if(photo)schema.image=photos;
      // Keep the server-verified offer when the browser cannot refresh the commercial catalogue.
      if(available)schema.offers={"@type":"Offer",url:schema.url,priceCurrency:'BRL',price:product.price.toFixed(2),availability:'https://schema.org/InStock'};
      else if(eligible instanceof Map||!product.available||schema.offers?.price!==product.price.toFixed(2))delete schema.offers;
     }
     if(schema['@type']==='BreadcrumbList')schema.itemListElement.at(-1).name=product.name;
    }
    script.textContent=JSON.stringify(schemas).replace(/</g,'\\u003c');
    if(script.hasAttribute('data-kaia-product')){
     script.type=schemas.some(schema=>schema['@type']==='Product'&&schema.offers)
      ?'application/ld+json':'application/json';
    }
   }catch{}
  }
 }
}
