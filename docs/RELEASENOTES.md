# v1.0.0 — Casa Gohan

Primeira versão completa do sistema de gestão da **Casa Gohan**, buffet por quilo em Arujá, SP.

O sistema acompanha o prato do momento da pesagem até o fechamento do caixa, e está no ar em **[casagohan.vercel.app](https://casagohan.vercel.app)**.

---

## O que entrou

### 🧾 Comandas

Comanda aberta no nome do cliente. O prato é pesado, o sistema multiplica pelo preço do dia e lança na hora. Bebidas, porções e a embalagem de marmitex entram na mesma conta. O fechamento aceita dinheiro, débito, crédito e Pix, separados ou divididos entre formas.

### 🍚 Cardápio do dia

Os pratos do buffet são ativados um a um. Ao ativar, o sistema mostra exatamente o que vai sair do estoque, com o saldo antes e depois, e só desconta depois da confirmação.

O cardápio tem busca, filtros e cartões que mostram os ingredientes de cada prato e o status na hora.

### 📦 Estoque que fecha

Insumos com unidade, saldo e mínimo. Ficha técnica ligando cada prato aos ingredientes. Entrada, saída e ajuste de saldo, com alerta do que precisa ser reposto hoje.

### 💰 Caixa conferido

Abertura com valor inicial, acompanhamento do movimento durante o serviço e fechamento comparando três números: o que o sistema registrou, o que foi contado na gaveta e o que a maquininha reporta — com a diferença calculada.

### 📊 Dashboard

Vendas por dia e ranking dos itens mais vendidos no período.

### 👥 Equipe

Dois perfis. O **gerente** vê tudo e cadastra, ativa, remove e troca a senha dos caixas. O **caixa** opera comandas, caixa, estoque e dashboard.

Cada pessoa tem a aba **Meu perfil**, onde vê seus dados de acesso e troca a própria senha informando a atual.

---

## As regras que o sistema garante

Estas valem no servidor, não só na tela. Não dá para burlar por engano nem chamando a API direto.

| Regra | Por quê |
| :-- | :-- |
| O que foi pro buffet **não volta** ao estoque | Comida de buffet não é reaproveitada |
| Sem ingrediente, **não ativa** o prato | Evita vender o que não tem |
| Estoque **nunca fica negativo** | Saldo negativo é erro de digitação, não é informação |
| Abrir o caixa **zera o buffet do dia** | Cada dia começa com o cardápio limpo. Bebidas continuam no ar |
| Buffet por quilo e marmitex **não saem do cardápio** | São itens fixos. O preço muda na promoção, o item não some |
| Servidor público paga **20% a menos no prato** | O desconto incide só sobre o item por quilo. Bebidas no valor cheio |
| Dado de cliente **tem prazo** | Nome e telefone somem 90 dias depois, como manda a LGPD |
| Operação sensível **fica registrada** | Prestação de contas: nada é apagado pela aplicação |

### 🔒 Registros e privacidade

O gerente tem uma tela de **Logs** com quem fez o quê e quando: entradas no sistema e tentativas que falharam, trocas de senha, mudanças de preço, movimentos de estoque, comandas canceladas e caixas abertos e fechados.

A tela **Dados e privacidade** atende aos pedidos previstos na LGPD: busca pelo nome ou telefone, entrega dos dados em arquivo aberto e exclusão do que identifica a pessoa, mantendo a venda nos relatórios por obrigação fiscal.

Nome e telefone de comandas encerradas são apagados sozinhos depois de 90 dias.

---

## Identidade visual

A aplicação inteira vestiu a cara da casa: o vermelho da fachada, o creme do salão, a serif das placas e o onigiri da marca, da tela de login ao ícone da aba do navegador.

---

## Para quem for rodar

- As tabelas são criadas pelo `python seed.py`, que já popula o cardápio e o estoque da casa.
- O `seed.py` sorteia a senha do gerente e a do caixa e mostra as duas no terminal, uma única vez. Para escolher as suas, defina `SEED_GERENTE_SENHA` e `SEED_CAIXA_SENHA` antes de rodar.
- Cada pessoa troca a própria senha em **Meu perfil**, e o gerente troca a de qualquer um em **Usuários**.
- No plano gratuito do Render, o serviço hiberna depois de 15 minutos parado e o primeiro acesso demora de 30 a 60 segundos. Vale abrir o sistema alguns minutos antes de o restaurante abrir.

O passo a passo completo de instalação e publicação está no [README](https://github.com/plugiin1/Startup-Challenge-UMC-2026/blob/main/docs/README.md), e o tratamento de dados pessoais em [PRIVACIDADE.md](https://github.com/plugiin1/Startup-Challenge-UMC-2026/blob/main/docs/PRIVACIDADE.md).

---

*Startup Challenge UMC 2026*
