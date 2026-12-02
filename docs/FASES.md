# Plano de implementação aprovado

O prompt principal foi preservado em `docs/requisitos-originais.txt`.

Status em 02/12/2026: Fases 1 a 4 concluídas e aprovadas. Fechamento e referência do commit da Fase 4 em `CHECKPOINT-FASE-4.md`; implementação em `FASE-4.md`. Fase 5 implementada, validada e aprovada. Detalhes em `FASE-5.md`; fechamento e referência do commit em `CHECKPOINT-FASE-5.md`. A Fase 6 aguarda o prompt específico de implementação.

## Fase 1 — Fundação

Projeto Next.js/TypeScript, PostgreSQL, Prisma, autenticação com Better Auth, autorização por negócio, provisionamento inicial protegido, layout responsivo e navegação. Parâmetros iniciais reais; nenhuma pessoa ou venda fictícia no banco operacional. Configuração básica do nome do negócio com auditoria e controle de concorrência.

## Fase 2 — Gestão comercial

Contatos e oportunidades separados; cadastro com todos os campos do prompt, pesquisa, filtros, aviso de duplicados, perfil, notas, interações e Kanban com oito etapas. Toda oportunidade ativa exige uma tarefa comercial pendente com prazo. Concluir a última ação exige substituição ou encerramento. Histórico transacional de movimentações.

## Fase 3 — Produtividade

Central de tarefas (hoje, atrasadas, próximas e concluídas), cadência a partir da apresentação efetiva da oferta: D0 como evento; D2, D5 e D7 como tarefas; D14 condicional. Dias corridos em Fortaleza. Cancelamento por recusa/desinteresse; restrição no contato quando pedir para não ser contatado. Modelos editáveis nas dez categorias detalhadas na solicitação da Fase 3, comunicação manual, atalhos de WhatsApp/copiar telefone/copiar mensagem/registrar interação. Rotina diária de 30, 15 e 20 minutos. Dashboard de produtividade diário; revisão consolidada semanal integrada na Fase 5. Implementação e validação documentadas em `FASE-3.md`.

## Fase 4 — Conversão e clientes

Objeções, motivos de perda, venda/contrato separado de recebimento, conversão sem duplicar contato ou apagar histórico, checklist de sete passos, retenção e renovação como novo contrato relacionado ao anterior. Preços e origens históricos preservados. Onboarding no Kanban exige venda confirmada. Pagamento não é automaticamente confirmado. Meses de calendário com ajuste de fim de mês. Lembretes persistentes e idempotentes; nenhuma mensagem automática.

## Fase 5 — Inteligência comercial

Escopo ampliado pelo prompt específico: seis áreas do dashboard, filtros temporais/canal/plano/tipo, coortes, funil histórico, finanças, retenção, objeções/perdas e prioridades. Metas versionadas, simulador separado, revisão semanal com snapshot imutável e diagnóstico por regras explícitas. Cálculos sobre o banco existente, autorização por negócio, precisão monetária e evidências individuais. Regras completas, testes e limitações em `FASE-5.md`. Entrega aprovada; fechamento documentado em `CHECKPOINT-FASE-5.md`.

## Fase 6 — Finalização

Configurações completas (planos, entregáveis, metas, canais, etapas, modelos, objeções, motivos, antecedências e preferências), CSV, arquivamento/exclusão segura, privacidade, backups/restauração, acessibilidade, responsividade, testes integrados e documentação. Segurança e validação acompanham todas as fases.

### Critérios adicionais obrigatórios para a Fase 6

- **Restauração de backup em ambiente isolado:** restaurar uma cópia em instância/diretório separados do banco operacional, com versão compatível do PostgreSQL. Conferir inicialização, migrações, integridade referencial, autenticação e recuperação de contratos, pagamentos, tarefas e histórico. Registrar procedimento, duração, evidências e limitações; proteger a cópia restaurada e impedir disparos externos. Comparação de hashes não substitui esse ensaio. Nunca restaurar sobre o banco operacional durante o teste.
- **Validação em aparelho móvel físico:** testar navegação, formulários, teclado, datas, diálogos, rolagem, cópia de mensagens e abertura manual do WhatsApp em aparelho real. Exercitar contratação, pagamento, onboarding e renovação no ambiente de testes; registrar aparelho, sistema, navegador e resultados. Não enviar mensagens reais de teste. O viewport emulado atual não substitui essa validação.
- **Preparação para publicação segura:** definir hospedagem e banco independente, HTTPS, URLs e cookies de sessão, gestão de segredos fora do Git, acesso mínimo ao banco, configuração de recuperação de acesso, backups automatizados com restauração validada, migrações e rollback, logs sem dados sensíveis e monitoramento. Separar produção de testes e impedir provisionamento público indevido. Preparar checklist de implantação e operação; a publicação efetiva depende de autorização explícita.

Esses itens permanecem planejados, não executados no fechamento da Fase 4.

## Limites permanentes

Sem mensagens automáticas, descontos automáticos, integração bancária, pagamento automático, prontuário ou prescrição. Não inventar entregáveis. Não inserir registros demonstrativos no banco operacional. Não transformar metas em resultados. Não substituir o aplicativo de treinamento.

## Modelo futuro

Contact → Opportunity → Offer; Contact → Client → Contract → Payment. StageHistory, Interaction, Note, Task, CadenceRun/Step, Objection, LossReason, PlanDeliverable, OnboardingItem, RenewalReminder, RoutineItem/Completion e WeeklyReview serão acrescentados por migrações nas fases correspondentes. Não criar módulos simulados para preencher essas etapas.
