# JURISMIND

Plataforma educacional jurídica — primeira versão demonstrativa.

## Publicação
No GitHub, acesse **Settings → Pages**. Em **Build and deployment**, escolha **Deploy from a branch**, branch **main** e pasta **/(root)**. Salve e aguarde o deploy.

Endereço esperado: https://luizfellipefonse.github.io/jurismind/

## Limitações desta versão
- Pequeno conjunto demonstrativo de questões; não é banco completo.
- Estatísticas mantidas somente durante a sessão do navegador.
- Não há login, sincronização ou banco de dados remoto.
- Consulte sempre legislação vigente e fontes oficiais.


## Aplicação Next.js (nova fundação)

O repositório agora contém a fundação de uma aplicação Next.js em `app/`, além da versão estática inicial em `index.html`.

### Desenvolvimento
1. Instale Node.js LTS.
2. Execute `npm install`.
3. Copie `.env.example` para `.env.local` e preencha as variáveis públicas do Supabase.
4. Execute `npm run dev`.

### Supabase
Siga `docs/CONFIGURACAO-SUPABASE.md` e execute `supabase/schema.sql` no SQL Editor.

### Deploy
Para publicar a versão Next.js, importe este repositório na Vercel e configure as variáveis de ambiente do Supabase. O GitHub Pages hospeda apenas a versão estática; o Next.js precisa de um host compatível, como a Vercel.

A autenticação e o painel dependem da configuração do projeto Supabase. Não existem credenciais incluídas no repositório.
