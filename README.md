# NovaByte Soluções — portal e vitrine profissional

Site principal: https://novabytesolucoes.com.br/.

## Onde manter a página principal
- `index.html`: apresentação compacta, três grupos de serviços, projetos selecionados, contato e SEO. O catálogo completo permanece em `servicos/` e `projetos/`.
- `studio.css`: layout da página principal e das páginas institucionais, responsividade e redução de movimento.
- `brand.css` e `portal.css`: paleta azul e laranja compartilhada pelas páginas institucionais que já usam esses arquivos.
- `home.js`: menu móvel, filtros de projetos, animações progressivas e pausa das prévias. Sem formulários de envio ou acesso a dados privados.
- `assets/brand/novabyte-n.svg`: símbolo N geométrico azul e laranja da identidade solicitada. `assets/brand/novabyte-studio-blue-orange.jpg`: referência de ambiente enviada pelo proprietário, usada na abertura até 17/12/2026 sem edição de pixels.
- `assets/hero/`: vídeo curto da loja e imagem de capa, abertura da home desde 17/12/2026. O vídeo completo fica em `/experiencia/`.
- `assets/projects/`: capturas reais de telas públicas, sem dados de clientes ou sessões autenticadas.

O WhatsApp mantém o número existente +55 31 98377-1576 e mensagens distintas por serviço. Instagram: https://www.instagram.com/novabyte.solucoes/.

## Publicação existente
GitHub Pages publica a raiz da branch `main` do repositório `luandersonjesussantos063-eng/nova-byte`; `CNAME` mantém novabytesolucoes.com.br. Não publicar este portal como um novo projeto Sites/Higgsfield e não alterar o domínio para aplicar mudanças visuais.
Aguardar a execução de `pages build and deployment` terminar em sucesso no commit correspondente. Conferir o HTML e os arquivos CSS/JS no domínio real antes de anunciar a atualização. Cabeçalhos e tags existentes de Google Analytics, AdSense e privacidade foram mantidos; não são garantia de aprovação de anúncios ou posicionamento no Google.

## Sistemas independentes
Anuncia Lucas (`anuncia-lucas/`), Studio (`previa/`), Divulga (`divulga/`) e serviços/dados em `supabase/` são sistemas independentes. A reformulação da vitrine de 24/10/2026 não modifica seu código nem dados. W Prime está no projeto Sites existente e repositório estoque-vendas, fora desta publicação.

## Portfólio em 24/10/2026
W Prime Elétrica, Anuncia Lucas e NovaByte Studio. São projetos já desenvolvidos, autorizados pelo proprietário para a vitrine. Para W Prime, a captura e o link mostram o login público; o painel e os dados continuam protegidos. Studio informa que a prévia é conceitual por modelos. O proprietário pediu retirar Digo Petiscaria quando o endereço externo retornou 404; não foram feitas mudanças no site externo.

## Backup e verificação
- Branch remota anterior à reforma: `backup/site-before-turquoise-20261024-a5eccde`, commit a5eccdee8df61392a93a2e00f2c44fd3a4448724.
- Bundle completo local verificado: `/workspace/backups/novabyte-before-turquoise-2026-10-24.bundle`.
- `node --test scripts/tests/home-redesign.test.mjs` valida a identidade, integrações, serviços, projetos, âncoras e recursos locais.
- Testes de navegação executados com Chromium em 320, 390, 768 e 1440 px: menu, filtros, FAQ, pausa das prévias e ausência de rolagem horizontal. Preferência de redução de movimento conferida. Isso é emulação responsiva, não teste em aparelhos físicos.
- Google Analytics e anúncios foram neutralizados somente no navegador local de QA, para não gerar eventos/impressões de teste; os scripts de produção foram preservados.
- `scripts/tests/editorial-review.test.mjs` segue protegendo a pausa das notícias automáticas e os arquivos em revisão. A reforma não muda seu estado editorial.

## Identidade visual — referência corrigida em 27/10/2026
O proprietário rejeitou a aplicação da referência NB metálica e definiu a identidade correta: símbolo N geométrico, Nova azul/Byte laranja, base marinho e visual de empresa de tecnologia. A página inicial passa a usar “Tecnologia para um amanhã melhor.”, foto do ambiente fornecida, botões laranja, serviços sobre fundo claro e portfólio em marinho. Cabeçalhos, rodapés e a marca das nove páginas institucionais acompanham essa direção. O menu compacto, os serviços, projetos, contatos, privacidade, medição e domínio são mantidos. As referências metálicas anteriores deixam de ser usadas.

Validação: testes automatizados e recursos locais das nove páginas conferidos. A publicação é feita no mesmo GitHub Pages; conferir a execução do commit e o domínio antes de anunciar conclusão. A revisão visual no navegador cobre desktop; a configuração responsiva é revisada no CSS, sem alegar teste em aparelho físico.

## Consolidação visual — 29/10/2026

A direção azul e laranja de `6936570` prevalece. `brand.css` é a fonte dos tokens: base `#0B1526`, superfícies `#101F35`/`#15263F`, azul `#3475D6`/`#79ABF3`, laranja `#F39869`/`#F5AF8A` e papel `#F6F5F2`. Carregar esse arquivo depois dos estilos locais. Não reintroduzir a referência metálica, verde-limão ou roxo como identidade da NovaByte.

`brand-shell.css` e `brand-shell.js` unificam a assinatura, navegação acessível e rodapé de artigos e páginas comerciais. Ferramentas e editor PDF preservam seus controles; verde e vermelho continuam disponíveis para estados funcionais. Os cartões de serviços claros e o portfólio marinho compartilham o tratamento entre a inicial e os catálogos internos.

O favicon é o N geométrico. A imagem de compartilhamento é `assets/brand/novabyte-share-blue-orange.png`, com fonte editável SVG ao lado; `og-image.png` permanece compatível com links antigos. O cartão específico de avaliação mantém a arte do proprietário. Versão de cache dos estilos: `20261029-unified`.

Verificação desta consolidação: seis testes existentes aprovados; recursos locais, IDs e dados estruturados conferidos nas 57 páginas públicas afetadas. Scripts funcionais das ferramentas, integrações, URLs canônicas e regras editoriais preservados. Os sistemas independentes listados acima permanecem fora do escopo.

Conferência no domínio publicado: navegação do menu compartilhado, filtro de projetos e busca de ferramentas operacionais em navegador desktop. Ajustados o contraste da introdução de serviços no fundo claro e a numeração duplicada do catálogo. Revisão responsiva no CSS; não foi realizado teste em aparelho físico.

## Contato e mapa

`contato.html`, `contact.css` e `contact.js` apresentam os canais de contato e o mapa oficial obtido pelo recurso “Incorporar um mapa” do Perfil da Empresa no Google. O mapa só se conecta ao Google após o visitante tocar em “Carregar mapa do Google”; o endereço e o link externo funcionam sem carregar o iframe. A página orienta combinar atendimento presencial previamente. A política de privacidade descreve esse carregamento.

O formulário com envio por e-mail usa FormSubmit, integração e teste autorizados explicitamente pelo proprietário em 29/10/2026. Campos: nome, e-mail, WhatsApp opcional, serviço e mensagem. O destinatário é novabytesolucoes@gmail.com. A confirmação exigida pelo provedor deve ser concluída nessa caixa de entrada antes de anunciar entrega de pedidos validada. A página de retorno é contato-enviado.html, fora da indexação. Não desativar a proteção antispam.

Teste automatizado de envio: FormSubmit respondeu HTTP 403 / Cloudflare 1010, recusando o cliente deste ambiente. Não houve confirmação de entrega nem de envio de e-mail de ativação. O proprietário deve enviar um teste pela página publicada no navegador e, caso solicitado pelo provedor, confirmar a ativação em novabytesolucoes@gmail.com. Não repetir o teste automatizado ou contornar o bloqueio.

## Recuperação do contato após indisponibilidade do provedor

O proprietário confirmou erro HTTP 521 no envio humano ao FormSubmit. O formulário não envia mais solicitações a esse provedor: prepara uma mensagem localmente e oferece um link explícito para continuar no WhatsApp. Não há envio automático, armazenamento local ou confirmação falsa de recebimento. O visitante precisa enviar a mensagem no aplicativo. E-mail pelo formulário continua pendente de uma integração validada. O link mailto permanece disponível. Não reativar o FormSubmit nem trocar o destinatário/provedor sem validação e autorização para a nova integração.

## Web3Forms — integração preparada

O proprietário autorizou o Web3Forms como novo processador. A branch contato-web3forms prepara envio por JSON com confirmação de sucesso, timeout, preservação dos dados em caso de falha e alternativa pelo WhatsApp. `contact-config.js` deve manter emailEnabled=false e accessKey vazio até o acesso à conta do destinatário novabytesolucoes@gmail.com, criação da chave do formulário e validação do envio. A chave de formulário é um alias público do Web3Forms; não inserir credenciais de login nesse arquivo. O novo serviço exige login/criação de conta e aceite dos termos pelo proprietário. Não publicar como funcional antes dessa etapa.

Acesso ao Web3Forms confirmado na conta novabytesolucoes@gmail.com. Formulário existente 918a3b31-9f8b-4727-9af3-e3743c29a15f, com destinatário confirmado no painel. Nome/URL ajustados para NovaByte e https://novabytesolucoes.com.br/contato.html. Chave pública inserida em contact-config.js; emailEnabled permanece false. A revisão automática rejeitou o teste por exigir autorização explícita para essa mensagem separadamente. Não houve resposta de envio do provedor nem confirmação de entrega. Antes de habilitar, solicitar aprovação para o teste específico, executar um envio autorizado, validar resposta e destinatário e confirmar recebimento. A política de privacidade foi preparada para o novo processamento.

## Web3Forms habilitado após teste autorizado

O proprietário autorizou explicitamente um único teste com nome “Teste técnico”, e-mail/destinatário novabytesolucoes@gmail.com e mensagem “Teste de funcionamento do formulário NovaByte, sem dados de clientes”. A API https://api.web3forms.com/submit respondeu HTTP 200, success=true e “Form submitted successfully!”. Nenhum segundo teste foi enviado. A conta e o destinatário já foram conferidos no painel. `contact-config.js` habilita o envio por e-mail; a confirmação visual depende de resposta positiva da API. Em falha ou timeout os dados permanecem na página e a alternativa pelo WhatsApp fica disponível. Isso confirma aceitação pelo provedor; não representa leitura ou inspeção da caixa de entrada do destinatário.

## Estado atual do contato por e-mail (conferido no código em 30/11/2026)

Os trechos acima sobre FormSubmit e Web3Forms são histórico. O que `contact-config.js` e `contact-email.js` fazem hoje: o formulário envia para `https://kaia-glow.pages.dev/api/novabyte/contact`, com verificação Cloudflare Turnstile e honeypot, e o endpoint é fixado em `contact-email.js`. O código desse endpoint não está neste repositório.

Atenção: esse endereço pertence ao projeto de um cliente (Kaia Glow). Se esse projeto mudar, o contato da NovaByte pode parar. Pendente: criar um endpoint próprio da NovaByte (por exemplo, uma função no próprio Cloudflare Pages ou Supabase da NovaByte), trocar o valor em `contact-config.js`, atualizar a verificação em `contact-email.js`, os testes em `scripts/tests/contact-email.test.mjs` e a CSP (`connect-src`) das páginas, e só então validar um envio real. O botão de WhatsApp continua como alternativa.

## Melhorias de 28/12/2026 (branch `melhorias-site-20261228`)

- Home: novo title, H1 e subtítulo com "Site a partir de R$ 1.500"; destaques Kaia Glow, Pacífica Hair, W Prime Elétrica e Giro; LisiDiferi como "Em implantação · Compras ainda não liberadas".
- Projetos: grupos Clientes, Produtos próprios e Protótipos. Vita Italia sem link público até o checkout funcionar. Frelas e Prospect fora da vitrine. Giro e Pacífica Hair confirmados pelo proprietário como clientes.
- Preços publicados em `quanto-custa-site-lucas-do-rio-verde.html`. `criacao-de-sites-gratuitos.html` redireciona (meta refresh + canonical, noindex) para o guia de preços e saiu do sitemap.
- Dúvidas: seção "Condições" com FAQPage gerado a partir do texto visível (o teste `melhorias-20261228.test.mjs` compara os dois).
- Sobre (`empresa/`): texto do Luanderson, numeração 01/02 e espaço para foto (`data-founder-photo`). Instruções no comentário do HTML; não há imagem provisória.
- Depoimentos: `testimonials.js` lê `assets/data/depoimentos.json` e só mostra itens com `"autorizado": true` e `"autorizadoEm"`. Lista vazia = seção oculta.
- Rodapé: "Luanderson Jesus dos Santos · CNPJ 32.370.448/0001-93".

### Registro de leads do contato

Ao tocar em "Preparar mensagem para o WhatsApp", `contact.js` envia o pedido para a Edge Function `novabyte-lead` (Supabase `vajlhodqxskozuxxlujv`) antes de mostrar o link do WhatsApp. Se o registro falhar, o link continua disponível.

- Validação compartilhada: `supabase/functions/novabyte-lead/lead.mjs` (exige e-mail ou WhatsApp, aceite da política, honeypot, tempo mínimo de preenchimento, limite de links).
- Servidor: Turnstile validado com `TURNSTILE_SECRET_KEY`, limite de 5 envios/hora por IP e 200/hora no total via `nb_security_reserve` (escopo `contact`), IP só como HMAC. Segredos apenas nas variáveis da função.
- Tabela: `supabase/novabyte-leads.sql` (`public.nb_leads`, RLS ativo, sem acesso anon/authenticated).
- Guarda de 12 meses: `nb_leads_purge()` apaga pedidos com mais de 12 meses. Roda todo dia às 03:17 UTC pelo pg_cron (`nb-leads-purge-12-meses`) e, como reforço, após cada novo pedido. Conferir o agendamento com `select * from cron.job;`.

Implantação (antes de publicar a branch no GitHub Pages):
1. Rodar `supabase/novabyte-leads.sql` no SQL Editor (depende de `supabase/security-rate-limits.sql`, já usado pela auditoria).
2. `supabase secrets set TURNSTILE_SECRET_KEY=<chave secreta do widget 0x4AAAAAAF57SruFrE1J5Wzd>` (no painel Turnstile da Cloudflare). Opcional: `LEAD_HASH_SECRET`.
3. `supabase functions deploy novabyte-lead --no-verify-jwt --project-ref vajlhodqxskozuxxlujv`.
4. Enviar um teste autorizado pelo formulário publicado e conferir a linha em `nb_leads`.
**Estado atual: `leadEnabled:false`** em `contact-config.js` (tabela, limpeza e função já estão no Supabase; falta o secret `TURNSTILE_SECRET_KEY`). Para ligar: cadastrar o secret, trocar para `leadEnabled:true` e atualizar o `?v=` em `contato.html`. Os textos de registro da página só aparecem com a gravação ligada.
