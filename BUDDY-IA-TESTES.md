# Validação da Buddy IA (branch experimental)

A **main não foi alterada**. O módulo do navegador agora exige que `window.pbBuddyGetAccessToken()` retorne uma sessão Supabase Auth válida. Sem isso, a IA é bloqueada propositalmente para não expor conversas.

## Infra pendente antes de liberar

1. Criar/confirmar projeto Supabase Auth e migrar o login demonstrativo. O protótipo atual guarda senhas em texto simples em `pombuddy_accounts` no armazenamento do navegador; isso não é autenticação.
2. No Cloudflare Worker implantado, usar o modelo `cloudflare/buddy-worker.secure.example.js`; instalar os segredos `DIFY_API_KEY`, `SUPABASE_URL` e `SUPABASE_ANON_KEY`. Não colocar nenhum deles no frontend. Configurar o binding `RATE_LIMITER` e o domínio exato de origem.
3. Conectar o login Supabase à função `window.pbBuddyGetAccessToken=async()=> (await supabase.auth.getSession()).data.session?.access_token || null`, usando o cliente de autenticação real e recebendo a sessão **do Supabase**, nunca de `localStorage` editável manualmente.
4. Implantar o Worker e conferir as regras de isolamento de conversas (Dify `user` vinculado ao UUID validado do Supabase).
5. Testar em janela anônima, dois usuários diferentes e navegadores desktop/mobile.

## Testes mínimos

- Sem token ou com token inválido => HTTP 401 e nenhuma chamada ao Dify.
- Com JWT válido e mensagem => `answer` e `conversation_id`.
- Conversation ID de usuário A enviado por B => sem acesso ao histórico de A.
- Estourar o limite de solicitações => HTTP 429.
- Origem não autorizada => HTTP 403 (CORS não substitui autenticação).
- Dados de questionário enviados **somente após consentimento**; recusa permite continuar normalmente.
- Alternar contas, sair e entrar; nenhuma mensagem/conversa de A deve surgir na conta B.
- Desktop/mobile; erro de rede e resposta lenta não devem bloquear o questionário.
- Verificar se o projeto Dify implantado responde em modo blocking com usuário `supabase:<uuid>`.

**Atenção:** O Worker atualmente publicado fora do GitHub não foi atualizado por este PR. Não mesclar até concluir autenticação e testes reais. 

## Arquivos adicionais preparados (02/12/2026)
- `buddy-supabase-config.js`: URL e chave publicável do Supabase (campos intencionalmente vazios).
- `buddy-supabase-auth.js`: adaptador da sessão real com signUp/signIn/signOut, ainda **não ligado ao login demonstrativo**.
- `cloudflare/wrangler.toml`: modelo de deploy com limiter; validar namespace e permissões no Cloudflare antes de usar.
- `.github/workflows/buddy-security-checks.yml`: verificações estáticas automáticas, **não equivalem aos testes reais**.

### Por que não foi publicado automaticamente
O conector GitHub não possui acesso a Supabase Auth, Cloudflare Workers ou aos respectivos segredos. Não enviar `DIFY_API_KEY` ao repositório público. Não ligar a integração de produção ao fluxo demonstrativo que grava senhas no navegador. Publicação exigirá credenciais configuradas diretamente nas contas dos provedores e testes E2E com usuários de teste.

### Integração adicional necessária no frontend
Carregar SDK Supabase JS v2, `buddy-supabase-config.js` e `buddy-supabase-auth.js` na ordem correta e substituir os handlers de cadastro/login/sair antigos pelas chamadas `window.pbBuddyAuth.signUp/signIn/signOut`. As contas demonstrativas anteriores precisam de redefinição de senha ou cadastro novo no Supabase; nunca migrar senhas em texto puro.
