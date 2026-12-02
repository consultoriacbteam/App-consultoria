# Plano de implementação aprovado

O prompt principal foi preservado em `docs/requisitos-originais.txt`.

Status em 02/12/2026: Fases 1, 2 e 3 concluídas e aprovadas. Fechamento da Fase 3 documentado em `CHECKPOINT-FASE-3.md`. Fase 4 não iniciada, aguardando autorização.

## Fase 1 — Fundação

Projeto Next.js/TypeScript, PostgreSQL, Prisma, autenticação com Better Auth, autorização por negócio, provisionamento inicial protegido, layout responsivo e navegação. Parâmetros iniciais reais; nenhuma pessoa ou venda fictícia no banco operacional. Configuração básica do nome do negócio com auditoria e controle de concorrência.

## Fase 2 — Gestão comercial

Contatos e oportunidades separados; cadastro com todos os campos do prompt, pesquisa, filtros, aviso de duplicados, perfil, notas, interações e Kanban com oito etapas. Toda oportunidade ativa exige uma tarefa comercial pendente com prazo. Concluir a última ação exige substituição ou encerramento. Histórico transacional de movimentações.

## Fase 3 — Produtividade

Central de tarefas (hoje, atrasadas, próximas e concluídas), cadência a partir da apresentação efetiva da oferta: D0 como evento; D2, D5 e D7 como tarefas; D14 condicional. Dias corridos em Fortaleza. Cancelamento por recusa/desinteresse; restrição no contato quando pedir para não ser contatado. Modelos editáveis nas dez categorias detalhadas na solicitação da Fase 3, comunicação manual, atalhos de WhatsApp/copiar telefone/copiar mensagem/registrar interação. Rotina diária de 30, 15 e 20 minutos. Dashboard de produtividade diário; revisão consolidada semanal permanece na Fase 5. Implementação e validação documentadas em `FASE-3.md`.

## Fase 4 — Conversão e clientes

Objeções, motivos de perda, venda/contrato separado de recebimento, conversão sem duplicar contato ou apagar histórico, checklist de sete passos, retenção e renovação como novo contrato relacionado ao anterior. Preços e origens históricos preservados. Onboarding no Kanban exige venda confirmada. Pagamento não é automaticamente confirmado. Meses de calendário com ajuste de fim de mês. Lembretes persistentes e idempotentes; nenhuma mensagem automática.

## Fase 5 — Inteligência comercial

Oito cards e sete gráficos do dashboard, central de atenção e todos os dez indicadores obrigatórios. Períodos de 7/30/90 dias, mês atual e personalizado. Metas em faixas, por período e canal. Revisão semanal de sexta-feira com observações e decisões. Conversão do período mantém vendas/leads; explicitar possível >100% por vendas de leads antigos. Renovação por coorte de contratos elegíveis com término no período, incluindo renovação antecipada. Histórico para conversão por etapa; sem divisão por zero.

## Fase 6 — Finalização

Configurações completas (planos, entregáveis, metas, canais, etapas, modelos, objeções, motivos, antecedências e preferências), CSV, arquivamento/exclusão segura, privacidade, backups/restauração, acessibilidade, responsividade, testes integrados e documentação. Segurança e validação acompanham todas as fases.

## Limites permanentes

Sem mensagens automáticas, descontos automáticos, integração bancária, pagamento automático, prontuário ou prescrição. Não inventar entregáveis. Não inserir registros demonstrativos no banco operacional. Não transformar metas em resultados. Não substituir o aplicativo de treinamento.

## Modelo futuro

Contact → Opportunity → Offer; Contact → Client → Contract → Payment. StageHistory, Interaction, Note, Task, CadenceRun/Step, Objection, LossReason, PlanDeliverable, OnboardingItem, RenewalReminder, RoutineItem/Completion e WeeklyReview serão acrescentados por migrações nas fases correspondentes. Não criar módulos simulados para preencher essas etapas.
