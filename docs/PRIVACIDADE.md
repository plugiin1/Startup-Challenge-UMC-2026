# Privacidade e LGPD

Como o sistema da Casa Gohan trata dados pessoais, o que já está implementado e o que depende de decisão do restaurante.

Base legal: Lei 13.709/2018 (LGPD).

---

## 1. Dados pessoais tratados

| Dado | De quem | Para quê | Base legal | Prazo |
| :-- | :-- | :-- | :-- | :-- |
| Nome | Cliente | Identificar a comanda e chamar a pessoa no salão | Execução de contrato (art. 7º, V) | 90 dias após o fechamento |
| Telefone | Cliente | Diferenciar clientes de mesmo nome | Execução de contrato (art. 7º, V) | 90 dias após o fechamento |
| Nome, e-mail, perfil | Equipe | Login e controle de acesso | Execução de contrato de trabalho (art. 7º, V) | Enquanto durar o vínculo |
| Senha (hash bcrypt) | Equipe | Autenticação | Execução de contrato (art. 7º, V) | Enquanto durar o vínculo |
| Registros de ação | Equipe | Prestação de contas e segurança | Obrigação legal e legítimo interesse (art. 7º, II e IX) | 5 anos |
| Valores e itens vendidos | — | Contabilidade e fiscal | Obrigação legal (art. 7º, II) | 5 anos, sem identificar o cliente |

O sistema **não trata dado sensível** (art. 5º, II): nada de saúde, biometria, religião, origem racial ou opinião política.

O sistema **não trata dado de criança ou adolescente** de forma dirigida.

O sistema **não faz decisão automatizada** que afete o cliente, nem perfilamento.

O sistema **não compartilha** dados com terceiros para marketing. Não há integração com rede social, anúncio ou pixel de rastreamento.

---

## 2. Princípios aplicados (art. 6º)

**Finalidade e adequação.** Nome e telefone só existem para operar a comanda. Nenhum campo é coletado "por via das dúvidas".

**Necessidade — a minimização é real.** O telefone não é pedido na abertura da comanda: o sistema só pergunta quando já existe outra comanda aberta com o mesmo nome. Não há campo de CPF, endereço, e-mail do cliente nem data de nascimento.

**Transparência.** A janela de abertura da comanda avisa, no momento em que o dado é digitado, que o nome é apagado 90 dias depois do fechamento. Quando o telefone é pedido, a tela explica por que ele está sendo solicitado.

**Segurança.** Senhas com bcrypt, sessão por JWT assinado, acesso por perfil, banco acessível só pela API, tráfego em HTTPS e CORS restrito às origens do restaurante.

**Prevenção.** Os registros de ação permitem detectar acesso indevido.

**Responsabilização e prestação de contas.** Toda operação sensível fica registrada com autor, data e detalhe, e os registros não podem ser apagados pela aplicação.

**Livre acesso e qualidade.** O gerente consulta e entrega ao titular tudo que o sistema guarda sobre ele.

**Não discriminação.** O desconto de servidor público é aplicado por declaração no caixa e não gera cadastro nem marcação permanente da pessoa.

---

## 3. Direitos do titular (art. 18) — onde cada um é atendido

| Direito | Como o sistema atende |
| :-- | :-- |
| Confirmação de tratamento | **Dados e privacidade** → busca pelo nome ou telefone |
| Acesso aos dados | Mesma tela → **Entregar os dados**, que gera um arquivo com tudo que existe sobre a pessoa |
| Correção | O gerente edita a comanda aberta; comanda fechada é corrigida por anonimização e novo registro |
| Anonimização ou eliminação | Mesma tela → **Apagar os dados**. Nome e telefone saem de vez; o valor da venda permanece, sem identificação, por obrigação fiscal |
| Portabilidade | O arquivo entregue é JSON, formato aberto e legível por outro sistema |
| Informação sobre compartilhamento | Não há compartilhamento. A lista de operadores está na seção 5 |
| Revogação do consentimento | Não se aplica: o tratamento não se apoia em consentimento, e sim na execução do atendimento |
| Oposição | O cliente pode pedir a anonimização a qualquer momento pelo mesmo caminho |

Prazo de resposta ao titular: **15 dias**, conforme o art. 19, §1º.

Toda entrega e toda exclusão ficam registradas em **Logs**, com o nome de quem executou e a data, que é a prova de atendimento exigida pelo art. 6º, X.

---

## 4. Eliminação automática (art. 15 e 16)

Nome e telefone de comandas encerradas são apagados **90 dias** depois. A rotina roda sozinha toda vez que o caixa é aberto, e a tela **Dados e privacidade** mostra quantas comandas estão pendentes, com botão para forçar a limpeza.

O prazo é configurável pela variável `RETENCAO_CLIENTE_DIAS`.

O que sobra depois da anonimização — data, itens, valor, forma de pagamento — não identifica ninguém e é mantido pela obrigação fiscal do art. 7º, II.

---

## 5. Operadores (art. 39)

O restaurante é o **controlador**. Estes são os **operadores**, e todos mantêm os dados fora do Brasil:

| Operador | O que hospeda | Onde |
| :-- | :-- | :-- |
| Supabase | Banco de dados | Estados Unidos (Norte da Virgínia) |
| Render | API | Estados Unidos (Virgínia) |
| Vercel | Aplicação web | Rede global |

A transferência internacional é permitida pelo art. 33, V, por ser necessária à execução do contrato com o titular. Os três oferecem cláusulas contratuais de proteção de dados e são certificados pelo Data Privacy Framework.

> **Pendente do restaurante:** aceitar formalmente o adendo de proteção de dados (DPA) de cada um dos três. É um aceite no painel de cada serviço, não é mudança de código.

---

## 6. Segurança (art. 46 a 49)

Implementado:

- Senha nunca é guardada em texto, só o hash bcrypt, com mínimo de 8 caracteres
- Senhas óbvias são recusadas: as mais usadas do mundo, sequências, caractere repetido, o nome do restaurante e o próprio e-mail
- A sessão se encerra sozinha depois de 20 minutos parada, com aviso de 1 minuto antes
- Proteção contra força bruta: 5 tentativas erradas bloqueiam a conta por 15 minutos
- Trocar a senha encerra as sessões abertas, inclusive em outros aparelhos
- Sessão com token assinado e validade de 12 horas
- Acesso por perfil: o caixa não vê usuários, logs, dados pessoais nem o cardápio
- Conta desativada ou excluída perde o acesso na hora, mesmo com token válido na mão
- O tempo de resposta do login é o mesmo para e-mail existente e inexistente, para não revelar quem tem conta
- Cabeçalhos de segurança em toda resposta da API e da aplicação, incluindo política de conteúdo e bloqueio de carregamento em moldura
- Nenhum segredo no repositório; as credenciais ficam em variáveis de ambiente
- HTTPS em toda a comunicação, CORS restrito às origens do restaurante
- Registro de toda entrada no sistema, inclusive das tentativas que falharam

Recomendado e ainda não implementado:

- Backup com restauração testada (o Supabase faz backup automático; falta testar a restauração)
- Segundo fator de autenticação, caso o sistema passe a ter dados de mais unidades

---

## 7. O que depende do restaurante, não do código

A LGPD não se cumpre só com software. Estes pontos são decisão e documento, não programação:

1. **Encarregado (DPO, art. 41).** Indicar uma pessoa responsável e publicar o contato dela. Em empresa pequena pode ser o próprio dono.
2. **Canal de atendimento ao titular.** Divulgar como o cliente pede seus dados: o WhatsApp do restaurante já serve, desde que esteja escrito em algum lugar visível.
3. **Aviso de privacidade ao público.** Um cartaz no caixa ou um texto no perfil do Instagram dizendo quais dados são coletados e por quê.
4. **Aceite dos DPAs** do Supabase, Render e Vercel.
5. **Plano de resposta a incidente (art. 48).** O procedimento está escrito em [SECURITY.md](SECURITY.md). Falta o restaurante definir quem executa cada passo e avisar quem.
6. **Termo de confidencialidade da equipe.** Quem opera o caixa tem acesso a nome e telefone de cliente.
7. **Revisão do prazo de 90 dias** junto à contabilidade do restaurante.

---

## 8. Como o gerente usa no dia a dia

**Um cliente pediu os dados dele.** Dados e privacidade → busque o nome → **Entregar os dados**. Envie o arquivo e guarde o pedido.

**Um cliente pediu para ser esquecido.** Mesma tela → **Apagar os dados**. Explique que o valor da compra continua no sistema por exigência fiscal, mas sem o nome dele.

**Desconfiança de acesso indevido.** Logs → filtre por "Tentativas que falharam" ou pelo período. Cada linha tem quem, o quê e quando.

**Alguém saiu da equipe.** Usuários → excluir. O histórico de vendas permanece, o acesso morre na hora.
