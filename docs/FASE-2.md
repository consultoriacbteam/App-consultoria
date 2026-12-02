# Fase 2 — Gestão comercial

## Entrega

Leads e oportunidades com persistência PostgreSQL, cadastro rápido, dados completos de identificação/aquisição/qualificação/negociação, pesquisa, filtros, duplicados, perfil, histórico e pipeline. As áreas comerciais já usam dados reais; os módulos das próximas fases continuam explicitamente separados.

### Rotas

- `/leads`: busca por nome e telefone, origem, prioridade, etapa, situação e período; paginação de 25 itens.
- `/leads/novo`: cadastro com campos essenciais e seção opcional de qualificação/negociação.
- `/leads/[id]`: dados, ofertas, última interação, próxima ação e histórico.
- `/leads/[id]/editar`: edição protegida por versão.
- `/pipeline`: oito etapas, cards arrastáveis e seletor alternativo, valores e quantidades filtrados.
- `/dashboard`: atalhos e próximas seis ações reais por prazo. Os indicadores completos permanecem na Fase 5.

### Fluxo de utilização

1. Cadastrar o nome, origem e próxima ação com data/hora; qualificar no cadastro inicial ou depois.
2. Registrar interações ou observações pelo botão do perfil, lista, card ou dashboard.
3. Mover entre etapas; cada alteração registra nomes anterior/novo, data e autor.
4. Concluir a ação registrando o resultado e a ação seguinte, sem deixar a oportunidade descoberta.
5. Se houver perda, informar o motivo. Se houver pedido de não contato, registrar a restrição.
6. Para retirar o lead da lista sem apagar o histórico, arquivar com confirmação. A restauração exige próxima ação e respeita restrições de contato.

## Banco e decisões

Novas entidades: `Contact`, `Opportunity`, `CommercialTask`, `CommercialEvent`, `StageHistory` e `Offer`. As interações e observações são eventos tipados, com autor e data; não constituem tabelas separadas nesta etapa.

Toda oportunidade aberta exige ao menos uma tarefa pendente com descrição e prazo. O servidor valida a regra, e gatilhos de restrição no PostgreSQL a conferem ao final de cada transação. O gatilho bloqueia a oportunidade durante a verificação para serializar alterações simultâneas.

O contato mantém identidade e qualificação; a oportunidade mantém etapa, prioridade, valor e resultado. O esquema permite novos ciclos comerciais no futuro. Nesta fase, o cadastro cria a primeira oportunidade e a interface opera esse ciclo.

O último contato deriva de interações, não de simples edição de cadastro. Uma observação não altera a data do último contato. A data de entrada é tratada como dia civil no fuso de Fortaleza; tarefas e interações usam instantes UTC apresentados em Fortaleza.

As ofertas preservam nome do plano, valor e data de apresentação. Novas apresentações não sobrescrevem ofertas anteriores. Registrar ou mover uma etapa não confirma venda, recebimento ou envio de mensagens.

Duplicados são sugeridos por telefone normalizado e e-mail. É possível confirmar uma duplicidade legítima; não há fusão automática. Cadastros repetidos com o mesmo identificador não criam novas pessoas. Interações usam identificador de solicitação para impedir repetição. Edições/movimentações usam versão para impedir sobrescrita silenciosa.

Todas as consultas e ações comerciais obtêm o negócio pela sessão. Referências de canal, objetivo, plano e etapa são validadas dentro desse negócio. A troca de etapa, a tarefa e o histórico usam transações.

## Limites da fase

- Onboarding e retenção estão visíveis, mas exigem confirmação de venda, prevista na Fase 4. Não há conversão fictícia em cliente.
- A próxima ação básica é funcional; a central de tarefas, cadências, biblioteca de mensagens e rotina diária serão concluídas na Fase 3.
- Objeções são texto comercial nesta fase; categorias e negociações estruturadas serão aprofundadas na Fase 4.
- A perda possui motivo textual obrigatório. A administração de categorias/motivos será implementada nas configurações completas.
- Exclusão é arquivamento reversível. Exclusão definitiva, exportação e política de retenção permanecem na Fase 6.
- Sem disparos de mensagens, integração bancária, pagamento automático ou dados clínicos.

## Verificações

- Nove testes unitários: parâmetros iniciais, moeda, telefone, fuso, datas inválidas, valores monetários, validação de próxima ação/oferta e intervalos de busca.
- Dois cenários E2E: fundação e ciclo comercial completo no Edge, incluindo arrastar/soltar, edição em duas abas e layout mobile de 390 px.
- Verificação de integração: isolamento por negócio, referências cruzadas rejeitadas, idempotência, duplicados, concorrência, bloqueio de etapas pós-venda, valores históricos e restrição de contato.
- A tentativa direta de cancelar a última ação de uma oportunidade aberta é rejeitada pelo banco.
- Teste de reinicialização da aplicação verifica os dados comerciais, o histórico e a situação de perda persistidos.
- Capturas de telas preenchidas foram inspecionadas em `.local/screenshots`; são de um banco de testes separado.

Os testes usam apenas `crm_e2e`; não inserem pessoas ou negócios fictícios no banco operacional `crm`.

```powershell
npm run db:migrate
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run test:restart
npm run test:commercial
npm audit
```

Execute reinício e integração após o E2E. A integração acrescenta registros exclusivos no banco de testes. Antes de uma nova rodada E2E, o próprio executor recria esse banco isolado.
