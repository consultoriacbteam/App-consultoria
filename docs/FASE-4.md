# Fase 4 — Vendas, clientes, onboarding e retenção

Data: 02/12/2026, America/Fortaleza. Base: commit `d11ff18` da Fase 3. Implementação aprovada pelo responsável pelo projeto. Fechamento e identificador do commit registrados em `CHECKPOINT-FASE-4.md`. A Fase 5 não foi iniciada. Requisitos recebidos preservados em `requisitos-fase-4.txt`.

## Arquitetura e preservação

Mantidos Next.js, React, TypeScript, PostgreSQL, Prisma, Better Auth, identidade visual e componentes existentes. O domínio foi ampliado em `src/modules/clients`; operações autenticadas estão em `src/app/(crm)/clientes/actions.ts`.

`Contact` continua sendo o cadastro da pessoa. `Client` acrescenta sua condição de cliente, com contato único. `Sale` registra a confirmação da contratação e sua chave de idempotência. Cada venda corresponde a um `Contract`, com condições históricas próprias. `Payment` registra entradas e estornos independentes. Não há cópia do lead nem remoção de propostas, interações e movimentações.

Onboarding e renovação usam `CommercialTask` com vínculo ao contrato. O acompanhamento funciona mesmo com a oportunidade ganha. Histórico de relacionamento e objeções usam `CommercialEvent`; motivo da perda e objeções em texto já existentes foram preservados. Nenhum dashboard analítico da Fase 5 foi criado.

## Funcionalidades e acesso

### Vendas e conversão

- `/vendas`: pesquisa por nome/telefone e filtros contratuais/financeiros.
- `/vendas/nova`: confirmação explícita a partir de oportunidade aberta, também acessível no perfil do lead.
- Registro de plano, valor, contratação, vigência, forma acordada, origem e observações.
- Uma transação confirma a venda, vincula a cliente, cria contrato, marca a oportunidade como ganha, interrompe follow-ups, registra a movimentação para onboarding e cria as tarefas de acompanhamento.
- Chaves únicas e bloqueio transacional impedem repetição da venda e duplicação da cliente por contato. Repetir a mesma solicitação retorna o mesmo contrato.
- Planos mensal e trimestral existentes são reutilizados. Nome, preço e duração podem ser editados em Configurações; contratos e ofertas anteriores mantêm seus valores históricos.

### Contratos

- `/contratos` e `/contratos/[id]`: lista, filtros e detalhe unificado da venda/contrato, pagamentos, onboarding e renovação.
- Situações calculadas pelas datas locais: aguardando início, vigente, próximo do vencimento, encerrado e cancelado. Não dependem de uma tarefa de atualização diária de status.
- Duração sugerida em meses de calendário, com ajuste ao último dia do mês, incluindo anos bissextos. Datas podem ser ajustadas antes da confirmação.
- O encerramento é o último dia de vigência, inclusive. Renovação começa, por padrão, no dia seguinte; o servidor rejeita sobreposição com o contrato anterior.
- Cancelamento exige motivo e confirmação, cancela tarefas pendentes daquele contrato e preserva o histórico e outros contratos. Não gera estorno automaticamente.

### Recebimentos e estornos

- Valores armazenados em centavos inteiros. Valor previsto é o valor histórico contratado.
- Cada movimentação informa valor, data, método, observações e responsável.
- Recebimentos parciais e múltiplos; estornos parciais e totais. Histórico financeiro não é sobrescrito.
- Saldo = valor contratado menos recebimentos líquidos. Uma contratação de R$ 500 com recebimento de R$ 250 mostra saldo de R$ 250.
- Servidor rejeita recebimento acima do saldo e estorno acima do líquido recebido; bloqueios serializam operações concorrentes. Reenvio com a mesma chave não duplica movimentação.
- Situações: pendente, parcialmente pago, pago, parcialmente estornado e estornado. Quando existem estornos, a classificação evidencia esse histórico; os valores líquidos e o saldo continuam explícitos.
- Não existe integração bancária, cobrança, processamento de pagamento ou confirmação automática de recebimento.

### Onboarding

Sete tarefas por contrato: contratação, situação financeira, boas-vindas, coleta de informações, explicação da consultoria, organização do início e datas importantes. A primeira é concluída pela própria confirmação da contratação. As demais exigem registro do profissional. Há progresso percentual, situação, observações, resultado e data de conclusão. É possível reagendar ou voltar uma etapa para pendente.

Pagamento integral não é exigido: o profissional registra a situação financeira e as condições acordadas. Concluir todas as etapas movimenta o acompanhamento para retenção com histórico; reabrir uma etapa retorna ao onboarding. Isso não reabre a negociação comercial.

### Clientes, relacionamento e objeções

- `/clientes`: pesquisa por nome/telefone; filtros de ativos, onboarding pendente, próximos do vencimento, encerrados e cancelados. Uma cliente aparece uma única vez, mesmo com vários contratos.
- `/clientes/[id]`: cadastro vinculado, contratos, vendas, finanças, renovação e histórico de relacionamento, com acesso ao histórico comercial original.
- Interações e observações reutilizam o componente anterior.
- Objeções estruturadas no perfil do lead: seis categorias solicitadas, objeção, resposta apresentada e resultado. Motivo da perda continua obrigatório no fluxo existente.
- Restrição comercial pode ser registrada no perfil da cliente mediante confirmação. Interrompe follow-ups e lembretes de renovação, bloqueia nova renovação comercial e impede interação de saída; registros administrativos e contratos são preservados.

### Renovação e integração com tarefas/pipeline

- `/renovacoes`: lembretes que exigem atenção e consulta de todos os lembretes, com cliente, contrato, encerramento, resultado e registro de interação.
- Cada contrato recebe uma tarefa de renovação única, programada na confirmação. A central identifica os lembretes vencidos pelo relógio atual; não requer cron para criá-los posteriormente.
- Antecedência configurável entre 0 e 180 dias. O padrão inicial é sete dias e aplica-se aos novos contratos. Lembretes existentes preservam decisões anteriores e podem ser reagendados individualmente.
- Renovação exige confirmação, cria nova venda e contrato com novo valor e vínculo único ao anterior. Não sobrescreve vigência, valor ou recebimentos anteriores.
- Tarefas de onboarding e renovação aparecem na central existente, incluindo filtros específicos e acesso ao contrato, mesmo após o encerramento comercial.
- Pipeline mantém o quadro comercial e exibe oportunidades ganhas em acompanhamento, com etapa de onboarding/retenção e acesso ao perfil da cliente.
- WhatsApp continua manual. Abrir conversa não registra falsamente uma mensagem enviada.

## Banco e backup

Migração aditiva aplicada: `20261202094000_clients`. São nove migrações no projeto, sem pendências na aplicação local.

| Estrutura | Alteração |
| --- | --- |
| `Client` | Vínculo único com contato, negócio e contratos |
| `Contract` | Condições históricas, datas, cancelamento e renovação anterior |
| `Sale` | Confirmação, contrato único, oportunidade inicial única e chave de repetição |
| `Payment` | Livro de recebimentos e estornos por contrato |
| `CommercialTask` | Contrato, código único de etapa e observações |
| `CommercialEvent` | Categoria, resposta e resultado de objeções |
| `Plan` | Versão para impedir sobrescrita concorrente |
| `Business` | Antecedência de renovação |

Antes da migração, foi realizado backup físico consistente com PostgreSQL parado, seguido de comparação SHA-256 de **1.832 arquivos** e reinício do banco. Local: `.local/backups/phase4-2026-12-02T09-10-46-730Z`; metadados em `.local/backups/phase4-backup.json`. O ambiente embutido não inclui `pg_dump`, por isso foi utilizada cópia física com parada controlada. O backup depende da versão compatível do PostgreSQL; não representa exportação SQL portátil. Não foi realizado ensaio de restauração desta cópia.

Não houve reset ou exclusão do banco operacional, inserção de clientes fictícias nele ou novas dependências de aplicação. Backup, dados, credenciais e capturas permanecem ignorados pelo Git.

## Validação

| Comando/verificação | Resultado |
| --- | --- |
| `npm test` | 16 testes aprovados em quatro arquivos |
| `npm run typecheck` | Aprovado |
| `npm run build` | Compilação de produção aprovada |
| `npm run test:e2e` | Quatro jornadas aprovadas: fundação, comercial, produtividade e clientes |
| `npm run test:commercial` | Regressão das regras comerciais aprovada |
| `npm run test:productivity` | Regressão da produtividade aprovada |
| `npm run test:clients` | Integração transacional, isolamento, financeiro, onboarding, renovação e restrições aprovados |
| `npm run test:restart` | Contratos, movimentações financeiras, onboarding e vínculo de renovação recuperados em novo processo |
| `npm audit --omit=dev` | Nenhuma vulnerabilidade reportada |
| Inspeção visual | Desktop e viewport móvel 390 × 844; histórico corrigido e capturas conferidas |

### Matriz dos 20 testes obrigatórios

| Fluxo | Evidência |
| --- | --- |
| 1. Confirmação da venda | E2E com checkbox de confirmação e integração |
| 2. Conversão em cliente | Cliente vinculada ao contato e oportunidade ganha |
| 3. Preservação de histórico | Objeções/interações visíveis após conversão; ofertas mantidas no banco |
| 4. Duplicidade | Duas confirmações simultâneas retornam o mesmo contrato; nova tentativa da venda encerrada é rejeitada |
| 5. Contrato | Registro, detalhe, cliente, condições e venda vinculada |
| 6. Vigência | Meses de calendário, virada de ano, fevereiro bissexto e ajuste anterior à confirmação |
| 7. Pagamento integral | Dois recebimentos de R$ 250 completam contratação de R$ 500 |
| 8. Pagamento parcial | R$ 250 recebidos deixam R$ 250 pendentes |
| 9. Estorno | Estorno parcial no navegador e total na integração; excesso rejeitado |
| 10. Situação financeira | Pendente, parcial, pago, parcialmente estornado e estornado |
| 11. Checklist | Sete etapas criadas e atualizadas com resultado |
| 12. Progresso | Avanço de 1/7 até 7/7; etapa de retenção confirmada |
| 13. Lembrete | Uma tarefa por contrato, data conforme antecedência; alteração de configuração preserva lembretes anteriores |
| 14. Renovação | Nova venda e contrato vinculados ao anterior |
| 15. Contrato anterior | Valor, identificador e histórico preservados; cliente permanece única |
| 16. Cancelamento | Motivo, cancelamento das tarefas do contrato e preservação dos demais contratos |
| 17. Tarefas | Onboarding/renovação continuam pendentes e acessíveis com oportunidade ganha |
| 18. Restrição de acesso | Rotas redirecionam anônimo ao login; negócio diferente não confirma venda, pagamento nem tarefa |
| 19. Persistência | Novo processo recupera contrato, finanças, onboarding concluído e renovação |
| 20. Responsividade | Listas, perfil, contratos e renovação sem overflow; cancelamento executado no viewport móvel |

Todos os cenários com dados demonstrativos foram executados em `crm_e2e`, separado de `crm`. As capturas de exemplo estão em `.local/screenshots/client-desktop.png` e `.local/screenshots/contract-mobile.png`.

## Limitações e decisões operacionais

- Operação local; nenhuma publicação ou integração bancária foi realizada.
- Validação móvel em navegador, não em aparelho físico. Nenhuma mensagem real de WhatsApp foi enviada.
- Lembretes são tarefas persistidas e exibidas nas centrais; não existem notificações push ou disparos automáticos.
- Listas e histórico consultam os registros do negócio. Paginação adicional para grande volume não foi introduzida nesta fase.
- O contrato é um registro administrativo de contratação; geração de documento jurídico, assinatura eletrônica e emissão fiscal não fazem parte desta entrega.
- Não é possível editar ou apagar lançamentos financeiros históricos: correções de recebimentos são registradas por estorno, preservando a trilha.
- O aviso de depreciação Prisma/pg já existente permanece, sem falhas na versão fixada. Não houve atualização incompatível de dependências.
- Ajustes encontrados nos testes: nome acessível do seletor de plano e estrutura do histórico da cliente. Ambos corrigidos e novamente validados.

A implementação foi revisada e aprovada antes do versionamento solicitado. Consulte `CHECKPOINT-FASE-4.md` para o registro do fechamento. O avanço para a Fase 5 aguarda o prompt correspondente. Os ensaios de restauração isolada, validação móvel física e preparação para publicação segura foram incluídos explicitamente na Fase 6.
