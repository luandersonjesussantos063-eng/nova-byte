import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validateLead,CONSENT_TEXT} from '../../supabase/functions/novabyte-lead/lead.mjs';
import {saveLead,LEAD_ENDPOINT} from '../../contact-lead.js';

const read=p=>fs.readFileSync(p,'utf8');
const decode=s=>s.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#x27;|&#39;/g,"'");
const base={fields:{name:'Maria Teste',email:'maria@example.com',phone:'',service:'Sites e lojas virtuais',message:'Quero um site para minha loja.'},consent:true,requestKey:'8f9f4b52-3c1a-4d6e-9a1b-2c3d4e5f6a7b',elapsedMs:9000,page:'/contato.html'};
const withFields=f=>({...base,fields:{...base.fields,...f}});

test('lead: aceita e-mail ou WhatsApp e normaliza',()=>{
 const ok=validateLead(base);assert.equal(ok.ok,true);assert.equal(ok.lead.consent_text,CONSENT_TEXT);assert.equal(ok.lead.phone,null);
 const phone=validateLead(withFields({email:'',phone:'+55 (65) 99999-1234'}));assert.equal(phone.ok,true);assert.equal(phone.lead.phone,'65999991234');assert.equal(phone.lead.email,null);
});
test('lead: recusa sem contato, sem aceite, robô, envio rápido e dados inválidos',()=>{
 const cases=[[withFields({email:'',phone:''}),'email'],[{...base,consent:false},'consent'],[{...base,botcheck:'x'},'botcheck'],[{...base,elapsedMs:500},'elapsed'],
  [withFields({email:'nao-e-email'}),'email'],[withFields({email:'',phone:'123'}),'phone'],[withFields({service:'Outro'}),'service'],[withFields({message:'curta'}),'message'],
  [withFields({message:'veja http://a.com http://b.com http://c.com http://d.com agora'}),'message'],[withFields({name:'A'}),'name']];
 for(const [body,field] of cases){const r=validateLead(body);assert.equal(r.ok,false,field);assert.equal(r.field,field)}
 for(const body of [null,[],'x',{...base,requestKey:'abc'}])assert.equal(validateLead(body).ok,false);
});
test('front-end: registro só vai ao endpoint da NovaByte e falha nunca vira sucesso',async()=>{
 let calls=0;const fields=base.fields;
 await assert.rejects(saveLead({endpoint:'https://kaia-glow.pages.dev/x',fields,consent:true,captchaToken:'t',fetchImpl:async()=>{calls++}}));
 await assert.rejects(saveLead({endpoint:LEAD_ENDPOINT,fields,consent:false,captchaToken:'t',fetchImpl:async()=>{calls++}}));
 await assert.rejects(saveLead({endpoint:LEAD_ENDPOINT,fields,consent:true,captchaToken:'',fetchImpl:async()=>{calls++}}));
 await assert.rejects(saveLead({endpoint:LEAD_ENDPOINT,fields:{...fields,email:'',phone:''},consent:true,captchaToken:'t',fetchImpl:async()=>{calls++}}));
 assert.equal(calls,0);
 for(const fetchImpl of [async()=>({ok:false,json:async()=>({success:false})}),async()=>({ok:true,json:async()=>({})}),async()=>{throw new Error('rede')}])
  await assert.rejects(saveLead({endpoint:LEAD_ENDPOINT,fields,consent:true,captchaToken:'t',requestKey:base.requestKey,elapsedMs:9000,fetchImpl}));
 assert.equal(await saveLead({endpoint:LEAD_ENDPOINT,fields,consent:true,captchaToken:'t',requestKey:base.requestKey,elapsedMs:9000,fetchImpl:async(url,o)=>{const b=JSON.parse(o.body);assert.equal(url,LEAD_ENDPOINT);assert.equal(b.consent,true);assert(!/service_role|secret/i.test(o.body));return {ok:true,json:async()=>({success:true})}}}),true);
});
test('nenhum segredo no front-end e CSP permite o endpoint',()=>{
 for(const f of ['contact-config.js','contact-lead.js','contact.js','contato.html'])assert(!/service_role|SUPABASE_SERVICE|TURNSTILE_SECRET|sk_live|eyJhbGci/i.test(read(f)),f);
 const contato=read('contato.html');assert(/connect-src[^;]*https:\/\/vajlhodqxskozuxxlujv\.supabase\.co/.test(contato));
 assert(contato.includes('data-contact-consent')&&/type="checkbox"[^>]*required/.test(contato));
 assert(contato.includes('Nosso número tem DDD 31, mas atendemos em Lucas do Rio Verde e em todo o Brasil.'));
 assert(read('privacidade.html').includes('Registro do pedido.'));
 const sql=read('supabase/novabyte-leads.sql');assert(sql.includes("created_at < now() - interval '12 months'"));assert(/cron\.schedule\('nb-leads-purge-12-meses'/.test(sql));assert(sql.includes('revoke all on function public.nb_leads_purge() from public, anon, authenticated'));assert(read('supabase/functions/novabyte-lead/index.ts').includes('nb_leads_purge'));assert(read('privacidade.html').includes('excluídos automaticamente 12 meses após o envio'));assert(sql.includes('enable row level security'));assert(sql.includes('revoke all on public.nb_leads from public, anon, authenticated'));
});
function faqMatches(page){
 const doc=read(page);
 const visible=[...doc.matchAll(/<details>\s*<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>\s*<\/details>/g)].map(m=>[decode(m[1].replace(/<svg[\s\S]*?<\/svg>/g,'').trim()),decode(m[2].trim())]);
 const ld=[...doc.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 const faq=ld.flatMap(d=>d['@graph']||[d]).find(d=>d['@type']==='FAQPage');
 assert(faq,page);assert.deepEqual(faq.mainEntity.map(q=>[q.name,q.acceptedAnswer.text]),visible,page);
 return visible;
}
test('FAQPage é idêntico ao texto visível',()=>{
 const duvidas=faqMatches('duvidas/index.html');assert.equal(duvidas.length,10);assert(read('duvidas/index.html').includes('id="condicoes"'));
 faqMatches('quanto-custa-site-lucas-do-rio-verde.html');
});
test('preços publicados e página gratuita redirecionada',()=>{
 const p=read('quanto-custa-site-lucas-do-rio-verde.html');
 for(const t of ['R$ 1.500 a R$ 2.500','10 a 15 dias úteis','R$ 2.000 a R$ 3.500','15 a 25 dias úteis','R$ 350 a R$ 600','2 a 4 dias úteis','Sob orçamento','Valores estimados. Domínio, hospedagem e serviços de terceiros são informados à parte, antes da contratação.'])assert(p.includes(t),t);
 const r=read('criacao-de-sites-gratuitos.html');assert(r.includes('http-equiv="refresh" content="0; url=/quanto-custa-site-lucas-do-rio-verde.html"'));assert(r.includes('noindex'));
 for(const f of fs.readdirSync('.',{recursive:true}).filter(f=>/\.(html|xml)$/.test(f)&&!f.startsWith('node_modules')&&f!=='criacao-de-sites-gratuitos.html'))assert(!read(f).includes('criacao-de-sites-gratuitos'),f);
});
test('home, projetos, sobre e rodapé seguem as novas regras',()=>{
 const home=read('index.html');
 assert(home.includes('<title>Sites, Lojas Virtuais e Sistemas em Lucas do Rio Verde | NovaByte</title>'));
 assert(home.includes('Site a partir de R$ 1.500, com escopo, prazo e valor definidos antes de começar.'));
 assert.deepEqual([...home.matchAll(/<article class="project-card[\s\S]*?<h3>(.*?)<\/h3>/g)].map(m=>m[1]),['G7 Barbearia','Kaia Glow','Pacífica Hair','W Prime Elétrica','Giro']);
 assert(!home.includes('LisiDiferi'),'30/12: LisiDiferi saiu da home e segue em /projetos/');assert(read('projetos/index.html').includes('Em implantação · Compras ainda não liberadas'));
 const port=read('projetos/index.html');
 const groups=[...port.matchAll(/<h3 id="grupo-[^"]+">(.*?)<\/h3>/g)].map(m=>m[1]);assert.deepEqual(groups,['Clientes','Produtos próprios','Protótipos']);
 for(const t of ['Protótipo · Loja em desenvolvimento','Em implantação · Compras ainda não liberadas','Protótipo · Imóveis ilustrativos','Produto próprio · Demonstração'])assert(port.includes(t),t);
 assert(!port.includes('vitaitalia.online'));
 const empresa=read('empresa/index.html');assert(empresa.indexOf('01 / TECNOLOGIA')<empresa.indexOf('02 / POR QUE'));assert(!empresa.includes('05 /'));
 assert(empresa.includes('Sou Luanderson Santos, desenvolvedor de software e responsável pela NovaByte.'));assert(empresa.includes('data-founder-photo'));
 assert(home.includes('Luanderson Jesus dos Santos · CNPJ 32.370.448/0001-93'));assert(!home.includes('>32.370.448 LUANDERSON'));
});
test('depoimentos ficam ocultos sem itens reais e autorizados',()=>{
 assert.deepEqual(JSON.parse(read('assets/data/depoimentos.json')),[]);
 assert(/<section class="nb-testimonials"[^>]*data-testimonials hidden>/.test(read('index.html')));
 assert(read('testimonials.js').includes("t.autorizado===true"));assert(!read('testimonials.js').includes('innerHTML'));
});

test('gravação de leads desligada até a chave do Turnstile estar no servidor; textos condicionais', () => {
  const cfg = fs.readFileSync(new URL('../../contact-config.js', import.meta.url), 'utf8');
  const page = fs.readFileSync(new URL('../../contato.html', import.meta.url), 'utf8');
  assert.match(cfg, /leadEnabled:false/);
  assert.match(page, /data-contact-note data-lead-note="[^"]*registramos seu pedido/);
  assert.match(page, /data-consent-tail data-lead-text="autorizo o registro[^"]*">autorizo o uso destes dados/);
  assert.match(fs.readFileSync(new URL('../../contact.js', import.meta.url), 'utf8'), /\[data-lead-note\],\[data-lead-text\]/);
});

test('30/12: cabeçalho com menu visível, rodapé completo e home sem avisos técnicos', () => {
  const pages = ['index.html','servicos/index.html','projetos/index.html','empresa/index.html','duvidas/index.html','como-funciona/index.html','avaliacoes/index.html','explorar/index.html','atendimento-local/index.html','projetos/kaia-glow/index.html','projetos/pacifica-hair/index.html','projetos/w-prime-eletrica/index.html','projetos/giro/index.html','projetos/g7-barbearia/index.html'];
  for (const f of pages) {
    const s = read(f);
    assert(s.includes('<nav class="nb-primary-nav" aria-label="Seções principais">'), f);
    assert(s.includes('<a class="header-contact" href="/contato.html">Pedir orçamento</a>'), f);
    assert(s.includes('aria-controls="studio-menu"'), f);
    assert(s.includes('Luanderson Jesus dos Santos · CNPJ 32.370.448/0001-93'), f);
    assert(s.includes('WhatsApp (31) 98377-1576'), f);
  }
  assert(read('servicos/index.html').includes('<a href="/servicos/" aria-current="page">Serviços</a>'));
  const home = read('index.html');
  assert(!/project-note|project-tech|02 \/ PROJETOS/.test(home));
  assert.equal((home.match(/class="nb-client-list"/g) || []).length, 1);
  assert(read('navigation.css').includes('.nb-home .site-scroll-preview .site-preview-window.nb-completed-preview{width:100%'));
});

test('30/12: abertura da home mostra lojas reais em vez do vídeo ilustrativo', () => {
  const home = read('index.html');
  assert(home.includes('class="hero-visual nb-showcase"'));
  assert(!home.includes('loja-abrindo') && !home.includes('hero-film'));
  for (const img of ['kaia-desktop', 'pacifica-desktop', 'kaia-mobile', 'pacifica-mobile']) {
    assert(home.includes(`/assets/hero/${img}.webp`), img);
    assert(fs.existsSync(`assets/hero/${img}.webp`), img);
  }
  assert(read('navigation.css').includes('@media(prefers-reduced-motion:reduce){.nb-shot-b{animation:none}}'));
});
