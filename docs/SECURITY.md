# Política de segurança

Este repositório é o sistema de gestão da **Casa Gohan**, usado por um restaurante real para comandas, estoque e caixa. Falhas aqui afetam dinheiro e dados de clientes, então levamos relatos a sério.

## Como relatar uma falha

**Não abra uma issue pública.** Issue é visível para qualquer pessoa, e um relato aberto vira um mapa para quem quiser explorar a falha antes de ela ser corrigida.

Use o canal privado do GitHub:

**Security → Advisories → Report a vulnerability**

[Abrir um relato privado](https://github.com/plugiin1/Startup-Challenge-UMC-2026/security/advisories/new)

O que ajuda no relato:

- O que a falha permite fazer, em uma frase
- Os passos para reproduzir, com o endereço e o perfil usado (gerente, caixa ou sem login)
- O que você esperava que acontecesse e o que aconteceu
- Prints ou a resposta da API, se tiver

Pedimos que **não** use dados reais de clientes para demonstrar a falha, e que não altere nem apague nada do banco de produção.

## Nosso compromisso

| Etapa | Prazo |
| :-- | :-- |
| Confirmação de que recebemos | 3 dias |
| Avaliação e resposta sobre a procedência | 7 dias |
| Correção de falha crítica | Assim que possível, com aviso a quem relatou |

Se o relato for procedente e você quiser, creditamos seu nome nas notas da versão que corrigir a falha.

## O que está no escopo

- A API em `restaurante-api-v557.onrender.com`
- A aplicação em `casagohan.vercel.app`
- O código deste repositório, incluindo o workflow de CI e os arquivos de configuração

Interessa especialmente: acesso a dados de outra conta, burla do controle de perfil (caixa acessando área de gerente), leitura ou alteração de dados sem login, injeção de SQL, execução de script na página, falha na baixa de estoque ou no fechamento de caixa que permita fraude, e exposição de dados pessoais de clientes.

## O que está fora do escopo

- Infraestrutura do Supabase, do Render e da Vercel. Relate direto a eles
- Indisponibilidade por sobrecarga. O plano é gratuito e hiberna por projeto, não por falha
- A lentidão do primeiro acesso depois de 15 minutos parado, que é a hibernação do plano gratuito
- Engenharia social com a equipe do restaurante
- Ausência de cabeçalho ou configuração sem impacto demonstrável
- Senhas fracas escolhidas pela própria equipe, desde que as regras do sistema tenham sido aplicadas

## O que o sistema já faz

- Senha guardada só como hash bcrypt, com mínimo de 8 caracteres e recusa de senhas óbvias
- Cinco tentativas de login erradas bloqueiam a conta por 15 minutos
- Trocar a senha encerra as sessões abertas em outros aparelhos
- Sessão encerrada automaticamente após 20 minutos parada
- Acesso por perfil, verificado no servidor em toda rota
- Conta desativada ou excluída perde o acesso na hora, mesmo com token válido
- Registro de quem fez o quê nas operações sensíveis, incluindo tentativas de login que falharam
- Dados pessoais de clientes apagados automaticamente após 90 dias
- Cabeçalhos de segurança e política de conteúdo na API e na aplicação
- CORS restrito às origens do restaurante
- Nenhuma credencial no repositório

## Limitações que conhecemos e aceitamos

Não são achados novos, já sabemos delas:

- O token de sessão fica no armazenamento do navegador, mitigado pela política de conteúdo
- Não há segundo fator de autenticação
- O bloqueio por tentativas é por conta, então alguém pode travar uma conta de propósito
- O backup do Supabase é automático, mas a restauração nunca foi testada

## Se houver um incidente

Quando um relato indicar que alguém de fora teve acesso ao sistema ou aos dados:

1. **Conter.** Revogar acesso, trocar credenciais e, se preciso, tirar o sistema do ar
2. **Registrar.** O que foi exposto, de quantas pessoas, quando começou e como foi descoberto
3. **Avaliar o risco** para quem teve dado exposto
4. **Avisar** quem precisa ser avisado, incluindo as autoridades quando o caso exigir
5. **Corrigir** a falha e publicar a versão com a correção
6. **Documentar** tudo, inclusive a decisão de não comunicar, se for o caso, com a justificativa

Quem conduz isso é o responsável indicado pelo restaurante.

---

Quais dados pessoais o sistema trata, por quanto tempo e como os direitos do titular são atendidos: **[PRIVACIDADE.md](https://github.com/plugiin1/Startup-Challenge-UMC-2026/blob/main/docs/PRIVACIDADE.md)**.
