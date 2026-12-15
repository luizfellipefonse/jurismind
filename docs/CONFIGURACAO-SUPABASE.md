# Configuração do Supabase — JURISMIND

Esta etapa prepara a base de dados e as políticas de acesso. Ela não cria uma conta Supabase nem configura credenciais automaticamente.

## 1. Criar o projeto
1. Acesse https://supabase.com/ e entre/crie sua conta.
2. Crie um projeto chamado `jurismind`.
3. Escolha uma região próxima dos usuários (por exemplo, São Paulo, se disponível).
4. Guarde a senha do banco em um gerenciador de senhas. Não a envie no chat.

## 2. Criar as tabelas
1. Abra o projeto e entre em **SQL Editor**.
2. Abra o arquivo `supabase/schema.sql` deste repositório.
3. Copie todo o conteúdo e execute no SQL Editor.
4. Confirme que as tabelas foram criadas em **Table Editor**.

## 3. Configurar autenticação
Em **Authentication → URL Configuration**:
- Site URL: endereço público de produção do JURISMIND.
- Redirect URLs: adicione também os endereços locais de desenvolvimento e produção.

Em **Authentication → Providers**, habilite Email. Para produção, configure SMTP próprio antes de depender de confirmação e recuperação de senha.

## 4. Variáveis de ambiente
Na aplicação, configurar:
- `NEXT_PUBLIC_SUPABASE_URL`: URL do projeto.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: chave publicável (anon/publishable).

Nunca colocar `service_role`, senha do banco ou segredo privado em variáveis `NEXT_PUBLIC_*`, no GitHub ou no navegador.

## 5. Próxima etapa
Após criar o projeto, envie apenas a URL do projeto e a chave publicável (anon/publishable) se quiser que eu prepare a integração do frontend. Não envie senha do banco, service-role key ou tokens pessoais.

## Segurança
O esquema inicial ativa Row Level Security (RLS) nas tabelas e limita tentativas, favoritos, revisões e sessões ao próprio usuário. Atribuição de papéis editoriais deve ser feita por um administrador confiável, nunca pelo formulário público de cadastro.
