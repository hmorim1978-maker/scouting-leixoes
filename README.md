# Scouting & Recruitment Platform — Leixões S.C.

Plataforma de scouting e recrutamento do Leixões S.C. (época 2026/27).

## Como está montada

| Parte | Onde | O quê |
|---|---|---|
| Página | Netlify (esta pasta, sem passo de build) | `index.html`, `app.css`, `app.js`, `runtime.js`, `theme.js`, `config.js` |
| Login e dados | Supabase (região UE) | Contas por email e palavra-passe; todos os dados na tabela `public.docs` |
| Código | GitHub | Cada alteração enviada para `main` é publicada pela Netlify |

- `app.js` é a aplicação (a mesma do protótipo). Lê e grava através de três serviços: `db`, `user` e `downloads`.
- `runtime.js` faz o login (entrar, criar conta, recuperar a palavra-passe) e fornece esses três serviços sobre o Supabase. Só carrega `app.js` depois de a pessoa entrar.
- `config.js` tem o endereço do Supabase e a chave pública (anon). A chave pode ser pública; quem decide o que cada pessoa pode ler ou alterar é a base de dados.

## Segurança

As permissões aplicam-se em três níveis:
1. **Interface**: menus e botões aparecem conforme as permissões.
2. **Ações e rotas**: cada ação é verificada antes de correr.
3. **Base de dados**: row level security em `public.docs` (ver `supabase/migrations`). A base de dados calcula as permissões de cada pessoa (perfil + ajustes individuais) e recusa leituras e escritas não permitidas, mesmo que alguém contorne a interface.

O proprietário é identificado pelo email confirmado guardado em `public.app_config` (fora deste repositório).

Os testes de permissões estão em `supabase/tests/rls_test.sql` e `supabase/tests/rls_scope_test.sql`. Correm dentro de uma transação que é sempre desfeita.

### O que cada scout vê

Um Scout só vê o que é dele:
- **Jogadores**: os que ele próprio adicionou (`createdBy`) e os das suas tarefas e dos seus relatórios.
- **Relatórios, tarefas e notas**: só os seus.
- Não vê o plantel, as necessidades, as equipas sombra, a área financeira, os utilizadores nem o trabalho de outros scouts.

Só edita os jogadores que adicionou. Quem tem "Ver todos os jogadores" (Diretor desportivo, Chief scout, Analista) vê a base de dados inteira. O proprietário pode alargar ou reduzir o acesso de cada pessoa em Utilizadores e permissões.

## Convites

1. O proprietário convida em Definições › Utilizadores e permissões (email, perfil, permissões).
2. A plataforma cria um link pessoal para esse convite e abre o email pronto a enviar (Gmail ou outra app de email). O proprietário carrega em Enviar.
3. A pessoa abre o link, vê o email do convite, escolhe o nome e a palavra-passe e entra logo com o perfil do convite.

Como funciona o link:
- O link leva um código aleatório (`#convite=…`). Com o convite só se guarda o hash SHA-256 do código; o código existe apenas no email enviado.
- A Edge Function `invite` (pública, porque a pessoa ainda não tem conta) verifica o código: convite em aberto, com menos de 30 dias. Só então cria a conta, com o email já confirmado.
- Ao entrar, `accept_invite` junta a conta à organização com o perfil e as permissões do convite.
- "Enviar o convite", no menu do convite, cria um link novo; o anterior deixa de funcionar.
- Se o email já tiver conta, a pessoa entra com a sua palavra-passe e o acesso abre-se.

Não é preciso serviço de email (SMTP) para convidar. Continua a ser útil para "Esqueceu-se da palavra-passe?", porque o serviço de email do Supabase envia poucos emails por hora.

A função `send-invite` foi retirada (responde 410) e pode ser apagada em Supabase › Edge Functions.

## Protótipo

O protótipo no claude.ai é gerado a partir destes mesmos ficheiros:

    python3 tools/build-prototype.py saida.html

Sem `config.js`, `app.js` corre em modo protótipo (armazenamento e contas do claude.ai). Qualquer alteração à app chega aos dois.
