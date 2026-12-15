# Configuração do Supabase — JURISMIND

Projeto Supabase: `aeihivkdhqpmrekdubud`
Project URL: `https://aeihivkdhqpmrekdubud.supabase.co`

## 1. Banco de dados
1. Abra o projeto Supabase.
2. Entre em **SQL Editor**.
3. Copie e execute integralmente `supabase/schema.sql`.
4. Confirme no Table Editor que as tabelas e políticas foram criadas.

## 2. Variáveis de ambiente
Configure no ambiente local e na hospedagem:
- `NEXT_PUBLIC_SUPABASE_URL=https://aeihivkdhqpmrekdubud.supabase.co`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY=` (cole a publishable key do projeto)

A publishable key é destinada ao cliente, mas deve ser gerenciada como configuração de ambiente. Nunca exponha senha do banco, tokens pessoais ou a chave secreta `service_role`.

## 3. Autenticação
Em **Authentication → URL Configuration**, configure:
- Site URL: domínio de produção da aplicação.
- Redirect URLs: `http://localhost:3000/auth/callback` e o domínio de produção seguido de `/auth/callback`.

Em **Authentication → Providers**, habilite Email. Configure SMTP próprio para entrega confiável de confirmação e recuperação de senha em produção.

## 4. Deploy
Importe o repositório GitHub na Vercel e adicione as duas variáveis de ambiente acima nos ambientes Production, Preview e Development. Faça um novo deploy após salvar.

## 5. Segurança
O esquema habilita RLS e limita dados pessoais ao próprio usuário. Não promova contas a admin/editor por formulário público; atribua papéis apenas por procedimento administrativo confiável.

## 6. Estado
O código possui os helpers de sessão e callback de confirmação. A integração só estará ativa após executar o SQL, configurar as variáveis e publicar a aplicação.


## 7. Painel administrativo
O painel fica em `/admin`. O acesso depende de `profiles.role` igual a `admin` ou `editor`. Não há endpoint público para conceder privilégios. A primeira conta proprietária deve ser promovida por um administrador do banco, após confirmação do e-mail cadastrado.

## 8. JURISMIND AI
Adicione `OPENAI_API_KEY` e `OPENAI_MODEL=gpt-6.3-astra` como variáveis privadas no ambiente Production da Vercel. Não use o prefixo `NEXT_PUBLIC_` na chave. A integração utiliza a Responses API. O uso da API pode gerar cobrança separada, conforme modelo e consumo.

## 9. Recursos de aprendizagem
Aulas, simulados, flashcards, progresso, planos e assinaturas usam tabelas protegidas por RLS. Conteúdo didático, questões e flashcards precisam passar pela revisão editorial antes de aparecer aos alunos.

## 10. Proteção de senhas
O cadastro da aplicação exige 12 caracteres, maiúscula, minúscula, número e símbolo. No painel Supabase, configure também o comprimento e a complexidade mínima em Authentication → Sign In / Providers → Email. A proteção contra senhas vazadas via HaveIBeenPwned está disponível somente no plano Pro ou superior; não faça upgrade sem avaliar custos.


A rota da IA aplica limite por usuário de 5 solicitações por minuto e 50 por dia. Ajuste os limites no código após avaliar custos e demanda.
