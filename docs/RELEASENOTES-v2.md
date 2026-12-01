# v2.0.0 — Segurança e salão

Segunda versão do sistema da **Casa Gohan**. A v1 colocou o restaurante inteiro no sistema; esta versão endurece a segurança e refaz as telas pensando em quem usa de verdade — gente mais velha, com pressa, num computador de balcão no meio do almoço.

No ar em **[casagohan.vercel.app](https://casagohan.vercel.app)**.

---

## 🔐 Segurança

**Cinco senhas erradas trancam a conta por 15 minutos.** Antes era possível tentar senha sem limite, o que permite descobrir uma senha fraca em segundos. O bloqueio é por conta, então travar um caixa não derruba o gerente, e um acerto zera o contador.

**Senha óbvia não entra mais.** Mínimo de 8 caracteres, e o sistema recusa as mais usadas do mundo, sequências, caractere repetido, o nome do restaurante e o próprio e-mail de quem está cadastrando. A tela mostra os requisitos marcando conforme a pessoa digita, em vez de recusar só no fim.

**Trocar a senha encerra as sessões abertas.** Inclusive em outros aparelhos. É o que faltava para "desconfiei de alguém e troquei a senha" realmente cortar o acesso.

**A sessão se tranca sozinha depois de 20 minutos parada**, com um aviso um minuto antes. Caixa esquecido aberto num computador de balcão deixa de ser uma porta destrancada.

**Outras mudanças de fundo:** o tempo de resposta do login passou a ser o mesmo para e-mail existente e inexistente, para não revelar quem tem conta; a API e a aplicação ganharam cabeçalhos de segurança e política de conteúdo; e a documentação da API pode ser fechada por variável de ambiente.

## 👤 Conta

**Cada pessoa pode excluir a própria conta**, com confirmação em duas etapas. Se for o único gerente ativo, o sistema avisa antes e não deixa — senão ninguém conseguiria administrar o restaurante.

**O e-mail aparece mascarado** no perfil, com um olho para revelar, protegendo de quem passa atrás do balcão.

## 🍽️ Salão mais simples de usar

Depois de mostrar o sistema para pessoas de fora, a comanda era o ponto que travava. A abertura mudou: saiu o campo pequeno no canto e entrou um **botão grande "Nova comanda"**, que abre uma janela com o campo do nome em letra grande. O telefone só aparece quando existem dois clientes de mesmo nome, com a explicação do porquê.

As comandas abertas e os produtos viraram **cartões maiores**, com área de toque maior e letra maior. A logo no topo leva ao Dashboard. O menu mostra só o ícone, sem repetir o nome da tela em que você já está.

## 📊 Correções que mudam o que você lê

**A quantidade do buffet estava enganando.** A tabela de mais vendidos mostrava "32.267" para o buffet por quilo — que são **32,27 kg**, não 32 mil unidades. Agora cada linha mostra a unidade certa, kg ou un, e a coluna de participação, que nunca tinha aparecido, mostra o peso de cada item na receita.

**O caixa ganhou o resumo do turno** — comandas fechadas, ticket médio e desde que horas está aberto — e um aviso quando ainda há comanda aberta no salão, que é o erro clássico de fechar o caixa e depois a conta não bater.

## ✨ Interface

Telas trocam com uma transição curta, e enquanto os dados vêm da API aparecem blocos de carregamento no lugar das mensagens de "nada encontrado" — antes o sistema parecia vazio por alguns segundos. A tipografia dos títulos pequenos mudou para uma fonte que não quebra em tela comum, o ícone da aba ficou maior e nítido, e as animações ficaram mais rápidas.

**Corrigido o 404 ao recarregar a página.** Dar F5 em `/comandas` dava erro; agora qualquer endereço pode ser recarregado ou digitado direto na barra.

---

## Para quem for atualizar

Esta versão espera uma coluna nova. **Rode no SQL Editor do Supabase antes de publicar:**

```sql
alter table usuarios
  add column if not exists senha_alterada_em timestamptz;

create index if not exists idx_logs_login on logs (entidade_id, acao, criado_em desc);
```

Se publicar o código antes de rodar isso, a API devolve erro 500 nas rotas de login.

Senhas abaixo de 8 caracteres continuam funcionando para entrar, mas qualquer troca a partir de agora exige as regras novas.

## Testes

A suíte subiu de 24 para **49 testes**, cobrindo as regras de estoque e caixa da v1 mais as novas: bloqueio por tentativas, encerramento de sessão ao trocar senha, recusa de senha fraca, exclusão da própria conta e o bloqueio do único gerente. Rodam no GitHub Actions a cada push, junto com o build do frontend.

---

Instalação e publicação: **[README](https://github.com/plugiin1/Startup-Challenge-UMC-2026/blob/main/docs/README.md)** · Dados pessoais: **[PRIVACIDADE](https://github.com/plugiin1/Startup-Challenge-UMC-2026/blob/main/docs/PRIVACIDADE.md)** · Relatar falha: **[SECURITY](https://github.com/plugiin1/Startup-Challenge-UMC-2026/blob/main/docs/SECURITY.md)**

*Startup Challenge UMC 2026*
