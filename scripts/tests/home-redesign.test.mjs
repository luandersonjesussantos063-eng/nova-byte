import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import vm from 'node:vm';
const home=fs.readFileSync('index.html','utf8');const html=home+fs.readFileSync('servicos/index.html','utf8')+fs.readFileSync('projetos/index.html','utf8');const css=fs.readFileSync('studio.css','utf8');
test('home retains business identity, integrations and honest conversion paths',()=>{
 assert(!/\bNova[\s-]+Byte\b/i.test(html),'marca deve aparecer sempre como NovaByte');
 assert.equal((home.match(/<h1\b/g)||[]).length,1);assert.equal((html.match(/class="service-card /g)||[]).length,7);const projectCardsHome=(home.match(/class="project-card /g)||[]).length;
 const projectCardsPortfolio=(fs.readFileSync('projetos/index.html','utf8').match(/class="project-card /g)||[]).length;
 assert.equal(projectCardsHome,5,'vitrine inicial destaca G7 Barbearia, Kaia Glow, Pacífica Hair, W Prime Elétrica e Giro');
 assert.equal(projectCardsPortfolio,12,'portfólio sem Frelas e Prospect apresenta doze projetos');
 assert.equal((html.match(/class="project-card /g)||[]).length,projectCardsHome+projectCardsPortfolio);assert(!html.includes('digopetiscaria.com.br'));for(const name of ['G7 Barbearia','Kaia Glow','W Prime Elétrica','Anuncia Lucas','NovaByte Studio','VITA ITALIA','Morada Imobiliária','NovaByte Divulga','W Elétrica','Pacífica Hair','Giro','LisiDiferi'])assert(html.includes(name),name);for(const name of ['NovaByte Frelas','NovaByte Prospect'])assert(!html.includes(name),name+' saiu da vitrine');
 const portfolio=fs.readFileSync('projetos/index.html','utf8');
 for(const link of ['https://usekaiaglow.com.br/','/imobiliaria/','/divulga/'])assert(portfolio.includes(link),link);
 for (const page of [portfolio]) {
  const cards = page.match(/<article class="project-card\b[^>]*>[\s\S]*?<\/article>/g);
  for (const [name, category, url] of [
   ['Pacífica Hair', 'sites', 'https://xn--pacficahair-qcb.com.br/'],
   ['Giro', 'sistemas', 'https://painel-estoque.novabytesolucoes.com.br/'],
  ]) {
   const matches = cards.filter(card => card.includes(`<h3>${name}</h3>`));
   assert.equal(matches.length, 1, name);
   assert(matches[0].includes(`data-category="${category}"`), name);
   assert(matches[0].includes(`href="${url}"`), name);
   assert(matches[0].includes('Projeto de cliente'), name);
  }
 }
 for (const name of ['VITA ITALIA', 'Morada Imobiliária']) {
  assert(portfolio.includes(`<h3>${name}</h3>`), name);
 }
 assert(portfolio.includes('imóveis, imagens e valores ilustrativos'),'demonstrativo imobiliário identificado');
 assert(portfolio.includes('acesso não público'),'sistemas internos protegidos');
 for(const phrase of ['Sites, lojas virtuais e sistemas para sua empresa','vender mais e trabalhar com menos planilha.','Lucas do Rio Verde','todo o Brasil','Design e identidade visual','Edição de vídeos','Marketing e conteúdo digital'])assert(html.includes(phrase),phrase);
 for(const tag of ['G-T7CCH2S8J7','G-XSB3WYJZ71','/analytics-prep.js','/portal-privacy.js','https://www.instagram.com/novabyte.solucoes/'])assert(html.includes(tag),tag);
 const serviceLinks=[...html.matchAll(/class="service-cta" href="([^"]+)"/g)].map(m=>new URL(m[1]));assert.equal(serviceLinks.length,7);assert.equal(new Set(serviceLinks.map(u=>u.searchParams.get('text'))).size,7);for(const url of serviceLinks)assert.equal(url.hostname,'wa.me');
});
test('anchors, local resources, accessible controls and reduced motion are valid',()=>{
 const ids=new Set([...home.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));for(const m of home.matchAll(/href="#([^"]+)"/g))assert(ids.has(m[1]),m[1]);
 for(const m of html.matchAll(/(?:src|href)="(\/[^"?#]+)(?:\?[^"#]*)?"/g))assert(fs.existsSync('.'+m[1]),m[1]);
 assert(html.includes('aria-controls="studio-menu"'));assert(html.includes('aria-label="Filtrar projetos"'));assert(css.includes('prefers-reduced-motion:reduce'));
 assert(html.includes('assets/brand/novabyte-n.svg'));assert(fs.statSync('assets/brand/novabyte-studio-blue-orange.jpg').size<350000);
 for(const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(m[1].includes('application/ld+json')){const data=JSON.parse(m[2]);assert(data['@context']);}else if(!m[1].includes('src='))assert.doesNotThrow(()=>new vm.Script(m[2]));}
 assert.doesNotThrow(()=>new vm.Script(fs.readFileSync('home.js','utf8')));
});

test('commercial home links to five honest project cases',()=>{for(const slug of ['g7-barbearia','kaia-glow','giro','w-prime-eletrica','pacifica-hair']){const route='/projetos/'+slug+'/';assert(home.includes('href="'+route+'"'));assert(fs.readFileSync('projetos/index.html','utf8').includes('href="'+route+'"'));const page=fs.readFileSync('.'+route+'index.html','utf8');assert.equal((page.match(/<h1\b/g)||[]).length,1);assert(page.includes('O que foi desenvolvido'));assert(page.includes('Quero algo parecido'));assert(!/\[X\]|\[frase real/.test(page));assert(fs.readFileSync('sitemap.xml','utf8').includes('https://novabytesolucoes.com.br'+route));}assert(home.includes('id="processo"'));assert(home.includes('Quanto custa?'));});

test('commercial home has clear pricing, legal identification, one privacy link and no ad script',()=>{assert(home.includes('32.370.448/0001-93'));assert(home.includes('R$ 1.500 a R$ 2.500'));assert(home.includes('10 a 15 dias úteis'));assert(home.includes('Ler avaliações reais no Google'));assert(!/google-adsense-account|adsbygoogle\.js|Tecnologia para um amanhã melhor|Boas ideias\. Soluções de verdade\.|Da sua ideia à próxima possibilidade\.|Opções de privacidade/.test(home));assert.equal((home.match(/href="\/privacidade\.html"/g)||[]).length,1);});
