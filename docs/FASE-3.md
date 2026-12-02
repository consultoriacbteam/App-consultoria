# Fase 3 — Produtividade

Entrega e validação em 02/12/2026, America/Fortaleza. A Fase 4 não foi iniciada.

## Checkpoint e preservação da Fase 2

A base anterior não tinha commits. Após conferir o escopo e executar typecheck, nove testes unitários, build, dois testes E2E, integração comercial, persistência e auditoria de dependências, foi registrado o commit `f6139e3` (`checkpoint: conclui Fase 2 - gestao comercial validada`). Detalhes em `CHECKPOINT-FASE-2.md`.

A Fase 3 amplia a mesma aplicação Next.js, autenticação, banco PostgreSQL, Prisma e componentes. Leads, oportunidades, Kanban, ofertas, histórico, isolamento por negócio e exigência de próxima ação foram preservados. A edição da próxima ação atualiza a tarefa existente para preservar seu vínculo com a cadência. O registro de interação compartilhado passou a montar o formulário ao abrir o diálogo, evitando conflitos com sua reutilização na central.

## Funcionalidades entregues

### Central de tarefas — `/tarefas`

Quatro visualizações: Hoje, Atrasadas, Próximas e Concluídas. Filtros por lead e tipo, paginação de 30 registros, acesso ao perfil, descrição, tipo, horário, etapa, prioridade e situação. Criação, edição, reagendamento, conclusão e cancelamento persistidos no servidor. Histórico de concluídas inclui oportunidades encerradas.

Conclusão exige resultado e escolha explícita da próxima ação: criar uma ação com prazo ou selecionar outra tarefa pendente da mesma oportunidade, já com prazo definido. Resultado gera interação no histórico; resposta recebida pode ser registrada junto. Cancelamento da última tarefa exige substituição enquanto a oportunidade permanecer aberta. Edições concorrentes são detectadas por versão e as operações são transacionais.

Hoje contém tarefas pendentes com vencimento no dia local, inclusive as já atrasadas. Atrasadas usa o horário atual. Próximas começa no dia seguinte. Concluídas mostra o histórico completo, paginado. Os contadores explicam seu período: tarefas de hoje por vencimento, concluídas hoje por conclusão e pendentes em todas as datas.

### Cadência comercial

Uma oferta efetivamente apresentada cria a cadência na mesma transação. Alterar apenas a etapa do Kanban não inicia cadência. D0 permanece como apresentação registrada; D+2, D+5 e D+7 são tarefas. D+14 depende da seleção explícita do profissional. Datas são calculadas a partir da apresentação real, em dias corridos, preservando o horário de Fortaleza, inclusive nas viradas de mês.

Cada apresentação tem no máximo uma cadência; cada etapa tem uma tarefa única. Só uma cadência pode estar ativa por oportunidade. Reenviar a mesma solicitação não duplica tarefas. Uma nova apresentação substitui a sequência anterior, preservando seu histórico. Reagendar uma etapa não desloca as demais.

O perfil mostra D0 e todas as etapas, datas, situações, resultados e motivo da interrupção. É possível cancelar etapas individualmente ou interromper a sequência inteira. Recusa/desinteresse encerra a oportunidade e cancela pendências. Solicitação de não receber mensagens também marca o contato como restrito; tarefas, reabertura comercial e registro de interação de saída são bloqueados no servidor. Respostas espontâneas e observações continuam registráveis.

Ofertas anteriores à atualização não recebem tarefas retroativamente sem decisão do profissional. O perfil oferece ativação explícita para a apresentação mais recente ainda sem cadência, usando sua data original e informando que alguns prazos podem já estar vencidos.

### Dashboard diário

Sete indicadores no dashboard e na central: tarefas de hoje, concluídas hoje, pendentes, atrasadas, follow-ups de hoje, leads aguardando resposta e oportunidades sem próxima ação. Destaque para atrasos e inconsistências. A espera de resposta usa a interação mais recente, evitando manter o alerta depois de uma resposta recebida.

### Biblioteca — `/mensagens`

Dez categorias: primeiro contato, qualificação, diagnóstico, apresentação, follow-ups D+2/D+5/D+7/D+14, objeções e indicação. Criação, edição, cópia, filtros e arquivamento. Modelos arquivados permanecem no banco. Mensagens iniciais usam linguagem natural, sem promessas ou entregáveis inventados. Campos `{nome}` e `{negocio}` são preenchidos ao selecionar uma mensagem no contato. Tarefas podem ter um modelo associado; etapas automáticas recebem o modelo ativo da categoria correspondente.

### WhatsApp e histórico

Abertura de conversa pelo telefone normalizado, cópia de telefone e mensagem, edição do texto antes de copiar e registro manual de contato realizado ou resposta recebida. O registro reutiliza o histórico existente. Abrir WhatsApp ou copiar conteúdo não registra falsamente um envio. Nenhuma mensagem é enviada automaticamente.

### Rotina diária

Três blocos persistidos por negócio e dia local: responder/qualificar (30 minutos), follow-ups (15) e relacionamento/prospecção (20). Marcar/desmarcar e progresso diário de até 65 minutos. Lembrete de revisão de sexta-feira; indicadores e decisões da revisão consolidada continuam reservados à Fase 5.

## Banco, integrações e operação

Duas migrações aditivas: `20261202031500_productivity` e `20261202031600_productivity_defaults`. Novas tabelas `Cadence`, `MessageTemplate` e `RoutineCheck`; novos campos de tipo, versão, idempotência, vínculo de cadência/modelo e resultado em `CommercialTask`. Índices únicos protegem cadências, etapas e marcações diárias. A migração popula apenas modelos comerciais, sem pessoas ou vendas fictícias. Negócios novos recebem os mesmos modelos no provisionamento.

As oito migrações do projeto foram aplicadas ao banco operacional, sem pendências. Não houve exclusão de tabelas, reset do banco operacional ou troca de arquitetura. Não foram adicionadas dependências de aplicação, API paga ou serviço de envio. O PostgreSQL existente é necessário; o WhatsApp é aberto por link externo e a área de transferência usa a API do navegador.

## Testes executados e resultados

| Verificação | Resultado |
| --- | --- |
| `npm run typecheck` | Aprovado |
| `npm test` | 12 testes aprovados em 3 arquivos |
| `npm run build` | Compilação de produção aprovada |
| `npm run test:e2e` | 3 cenários completos aprovados: fundação, comercial e produtividade |
| `npm run test:commercial` | Integridade, escopo, idempotência, concorrência e regras da Fase 2 aprovadas |
| `npm run test:productivity` | Cadência, datas, idempotência concorrente, isolamento, tarefa, próxima ação, cancelamento, rollback, recusa e restrição aprovados |
| `npm run test:restart` | Novo processo autenticou conta e recuperou negócio, histórico, tarefas, rotina e modelos arquivados |
| `npm audit --omit=dev` | Nenhuma vulnerabilidade reportada nas dependências de produção |
| Layout | Capturas desktop e viewport móvel de 390 × 844 conferidas; teste de ausência de overflow horizontal aprovado |

### Matriz dos 14 fluxos obrigatórios

| Fluxo | Evidência |
| --- | --- |
| 1. Oferta e geração da cadência | E2E de cadastro; integração verifica ausência de cadência sem oferta |
| 2. Prazos corretos | Comparação das quatro datas com apresentação; unidades cobrem mês e limite do dia local |
| 3. Ausência de duplicados | Regravação da oferta no E2E, reativação recusada e duas criações simultâneas com mesmo requestId |
| 4. Conclusão e resultado | E2E verifica resultado na aba Concluídas e evento no PostgreSQL |
| 5. Próxima ação | Seleção de tarefa existente e criação de nova no E2E; ausência rejeitada na integração |
| 6. Reagendamento | E2E move D+2 de Atrasadas para Próximas |
| 7. Cancelamento | Integração cancela etapa e sequência; pausa sem substituição faz rollback quando necessário |
| 8. Interrupção após recusa | Integração confirma oportunidade perdida e zero tarefas pendentes |
| 9. Restrição de contato | E2E remove WhatsApp e cancela pendências; integração rejeita nova tarefa e interação de saída |
| 10. WhatsApp | E2E confere URL normalizada e conteúdo real da área de transferência para mensagem e telefone |
| 11. Modelos | E2E cria, edita e arquiva; confere dez modelos iniciais e personalização no follow-up |
| 12. Filtros | E2E percorre Hoje/Atrasadas/Próximas/Concluídas, lead e tipo FOLLOW_UP |
| 13. Persistência | Novo processo da aplicação lê dados anteriores; PostgreSQL também foi reiniciado durante a validação |
| 14. Desktop e celular | E2E e inspeção das capturas; fluxo de restrição executado no viewport móvel |

Testes usam exclusivamente `crm_e2e`. Os registros demonstrativos das capturas não foram inseridos no banco operacional. Capturas estão em `.local/screenshots/productivity-desktop.png` e `.local/screenshots/productivity-mobile.png`.

## Ajustes encontrados na validação e limites

- Corrigido conflito entre formulários de interação reutilizados. A regressão comercial voltou a passar.
- Corrigida a interpretação do timestamp sem fuso pelo cliente SQL do teste no Windows; cálculo da aplicação foi conferido também pelo Prisma e pelos testes unitários.
- Na retomada, o PostgreSQL estava parado. Foi iniciado novamente; a primeira tentativa de migração durante a subida falhou transitoriamente. Nova execução confirmou as oito migrações, e todos os testes de integração e persistência passaram com o banco disponível.
- Há aviso de depreciação Prisma/pg sobre execução de queries na futura versão 9 do pg. A versão fixada atual passou nas verificações; não foi feita atualização incompatível de dependências.
- Validação móvel usa viewport de navegador, não aparelho físico. A URL e a cópia do WhatsApp foram verificadas; nenhum envio real foi feito.
- Os contadores são atualizados por navegação, recarregamento ou operação; não há notificações push nem envio automático. A cadência inteira já fica persistida ao registrar a oferta, dispensando cron para criar cada etapa.
- Implantação permanece local. Revisão semanal analítica, conversão, clientes e contratos seguem nas fases aprovadas correspondentes.

A Fase 3 foi aprovada pelo responsável pelo projeto. Seu fechamento é identificado pelo commit `feat: conclui Fase 3 - produtividade CRM`, posterior ao checkpoint da Fase 2. A conferência final está registrada em `CHECKPOINT-FASE-3.md`. A Fase 4 permanece aguardando autorização explícita.
