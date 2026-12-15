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
