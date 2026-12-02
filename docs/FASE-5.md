# Fase 5 — Dashboard e inteligência comercial

Implementação local em 02/12/2026, revisada e aprovada pelo responsável. O fechamento, a regressão repetida e a referência do commit estão em `CHECKPOINT-FASE-5.md`. A Fase 6 permanece não iniciada.

## Arquitetura e preservação

Mantidos Next.js, React, Prisma, PostgreSQL, Better Auth, componentes visuais e autorização existentes. A leitura parte das entidades operacionais; não existe banco analítico nem tabela de resultados do dashboard. `src/modules/intelligence/source.ts` lê um snapshot consistente do negócio em transação `RepeatableRead`. `calculate.ts` agrega no servidor e é compartilhado pelo dashboard, evidências, metas e revisões. `report.ts` valida referências de canal/plano e centraliza os períodos. `service.ts` salva metas e revisões de forma transacional.

Recharts 3.11.3 e react-is 19.3.1 foram adicionados com versões exatas. Os gráficos possuem tabelas equivalentes, legendas, séries selecionáveis e contêineres responsivos. Contagens e percentuais possuem gráficos separados. Sem IA externa, previsão, mensagens automáticas ou integração bancária.

O componente `DailySummary` da Fase 3 é reutilizado. Próximas ações, diálogos, Kanban, perfis, histórico, cadências, contratos, pagamentos e onboarding foram preservados. O contrato recebeu apenas uma âncora de navegação na seção de renovação; a rotina diária recebeu link para a revisão semanal.

## Acesso

| Caminho | Conteúdo |
| --- | --- |
| `/dashboard` | Seis áreas, produtividade diária e próximas ações existentes |
| `/relatorios` | Mesma central de inteligência e filtros, sem uma segunda implementação dos cálculos |
| `/relatorios/registros?metric=leads` | Registros da métrica; preserva filtros, mostra numerador e denominador quando aplicável |
| `/metas` | Metas por período, revisões, histórico e simulador |
| `/revisao-semanal` | Semana atual, comparação e registro manual do diagnóstico |
| `/revisao-semanal/[id]` | Indicadores e decisões preservados na data da revisão |

## Períodos, filtros e comparações

- Fuso único: `America/Fortaleza`, UTC−03, dias corridos. Intervalos incluem a data inicial e final, com limite superior exclusivo na meia-noite seguinte. Eventos posteriores ao instante de corte não entram no cálculo.
- Hoje, últimos 7/30/90 dias, mês atual, mês anterior, ano atual e personalizado. Personalizado exige datas válidas, ordenadas, sem futuro, com extensão máxima de três anos.
- O período anterior tem exatamente o mesmo número de dias e termina no início da seleção atual. Mês anterior como preset é calendário; a comparação é por extensão equivalente, não necessariamente outro mês completo.
- O dia atual é parcial. Coortes atuais e anteriores são acompanhadas até o corte atual; maturações diferentes ficam explicitadas. Uma comparação não afirma causalidade.
- Variação de taxa: diferença em pontos percentuais. Demais métricas: `(atual − anterior) / abs(anterior) × 100`. Anterior zero: diferença absoluta ou ausência de base, nunca infinito. Denominador zero: **Sem base de cálculo**.
- Posições atuais ignoram o intervalo selecionado, exibem referência atual e não inventam comparação histórica. A aplicação não dispõe de snapshots diários de todas as posições.
- Canal em leads, qualificação e oportunidades usa o cadastro atual. Contratos/vendas usam `originName`, preservado na contratação. Uma mudança de canal do contato não reescreve a origem histórica da venda.
- Plano restringe ofertas e contratos. Leads, qualificação, tarefas e distribuição/movimentações do funil não presumem plano contratado. Com plano selecionado, coorte mede sucesso nesse plano sobre a aquisição selecionada.
- Tipo restringe totais financeiros, ticket e carteira. Métricas expressamente denominadas **novas vendas** ou **renovações** mantêm sua definição e continuam separadas. O significado está explicado na tela.
- Metas têm seu próprio período e canal; não são silenciosamente restringidas pelos filtros globais do relatório.

## Dicionário de fórmulas — versão 1

Os valores monetários são armazenados e somados em centavos inteiros. Divisões de ticket/equivalente mensal só são arredondadas na apresentação em reais. Cada resultado oferece acesso aos registros que o fundamentam. Referência de contratação: `Contract.contractedAt`, informada na confirmação; tempo de fechamento utiliza o instante de confirmação no sistema, `Sale.createdAt`.

| Indicador | Regra e fonte |
| --- | --- |
| Leads recebidos | Contatos distintos com `Contact.createdAt` no período. `enteredAt`, editável/retroativo, não altera a contagem de novos cadastros. |
| Qualificados | Contatos distintos pela primeira movimentação histórica para Qualificação, Diagnóstico, Apresentação ou Fechamento. Saltos para etapas comerciais posteriores qualificam; onboarding ou venda isolada não presumem qualificação. Retornos não duplicam. |
| Ofertas apresentadas | Oportunidades distintas com `Offer.presentedAt` no período; múltiplas ofertas da mesma oportunidade contam uma vez nessa seleção. Apenas mover a etapa não cria oferta. |
| Novas vendas | Contratos com venda confirmada, `previousId` nulo e contratação no período. |
| Renovações | Contratos com venda confirmada, `previousId` preenchido e contratação no período. |
| Conversão do período | Novas vendas do período / novos cadastros do período × 100. Razão de volumes, pode superar 100%. |
| Conversão por coorte | Contatos cadastrados no período com primeira contratação confirmada até o corte / contatos dessa coorte × 100. Cada contato uma vez. |
| Fechamento | Oportunidades cuja primeira oferta (do plano selecionado, se houver) pertence ao período e que possuem confirmação inicial (`Sale.createdAt`) posterior à oferta / oportunidades da mesma coorte de ofertas × 100. |
| Ticket médio | Soma dos valores históricos dos contratos selecionados no período / quantidade desses contratos. Tipo permite separar novas vendas e renovações. |
| Contratado bruto | Soma de `Contract.valueCents` das contratações do período, inclusive as posteriormente canceladas. Cancelamentos aparecem separadamente; não apagam contratação histórica. |
| Recebido líquido | Soma dos recebimentos menos estornos por `Payment.receivedAt`, inclusive de contratos antigos. Pode ser negativo. |
| Estornos | Soma positiva das movimentações `REFUND` no período. |
| Saldo pendente | Posição: soma por contrato de `max(0, valor contratado − recebimentos líquidos até o corte)`, inclusive contratos cancelados. Não representa inadimplência. |
| Contratado em novas vendas/renovações | Soma histórica separada pela presença de `previousId`. |
| Equivalente mensal contratual | Posição: soma de valor / duração em meses dos contratos vigentes. Referência econômica mensal; não é recebimento, lucro ou receita recorrente garantida. |
| Ativos | Clientes distintos com contrato iniciado e encerramento igual ou posterior ao dia do corte, sem cancelamento vigente. Respeita plano/tipo/canal nos contratos. |
| Novos clientes | Clientes cuja primeira contratação inicial ocorreu no período. Renovações não criam clientes. |
| Onboardings pendentes | Posição: contratos não cancelados com checklist contendo tarefa não concluída. |
| Onboardings concluídos | Checklists atualmente com sete tarefas concluídas, cuja última conclusão ocorreu no período. |
| Vencimentos | Contratos vigentes com término dentro da antecedência configurada; janelas adicionais cumulativas de 7, 15 e 30 dias. Somam o valor histórico, sem presumir nova receita. Renovação já confirmada é identificada no detalhamento. |
| Renovações pendentes | Posição: tarefas `RENEWAL` pendentes com prazo atingido, em contratos não cancelados. |
| Encerrados | Contratos não cancelados com término no período e anterior ao dia de corte. |
| Cancelamentos | Contratos pela data de cancelamento no período, independentemente da contratação. |
| Taxa de renovação | Contratos com término no período, já alcançado até o corte, não cancelados até o término, com sucessor confirmado e não cancelado até o corte / contratos elegíveis × 100. A antecipação é atribuída ao original; vínculo único impede duplicação. |
| Tempo de fechamento | Dias entre criação da oportunidade e `Sale.createdAt` das novas vendas. Média aritmética e mediana; intervalos negativos excluídos. Base pequena é sinalizada nas explicações. |
| Tarefas concluídas | Tarefas atualmente concluídas com `completedAt` no período, incluindo pós-venda. |
| Follow-ups atrasados | Posição: tarefas `FOLLOW_UP` pendentes com prazo anterior ao corte, em oportunidades abertas. |

Não há dados de vencimento de obrigações financeiras; portanto, não se classifica inadimplência. Não há investimento de aquisição cadastrado; CAC, ROI e ROAS não são calculados. Planos e preços atuais não substituem valores dos contratos.

## Aquisição e funil

Canais iniciais preservados: indicação, Instagram, prospecção ativa e outros. Por canal: leads, qualificados, ofertas, novas vendas, conversão de coorte, razão do período, contratado, ticket e participação `leads do canal / total de leads × 100`. Menos de 20 leads **ou** menos de cinco vendas sinaliza amostra insuficiente para conclusões confiáveis; não existe ranking automático de superioridade.

Gráficos: distribuição da aquisição, evolução mensal e semanal (semanas começam na segunda-feira), vendas e conversão por canal, funil, contratado/recebido mensal, participação de novas vendas/renovações e contratações por modalidade. Períodos sem movimento são preenchidos com zeros, sem fabricar registros operacionais.

Funil nas seis etapas comerciais:

- **Distribuição atual:** oportunidades abertas na etapa atual.
- **Passaram no período:** oportunidades distintas com entrada em `StageHistory` na etapa durante a seleção; retornos não multiplicam a contagem.
- **Avanço:** entrantes com movimento posterior para posição comercial superior até o corte, divididos pelos entrantes. Pode haver saltos de etapas, sem inventar passagens intermediárias.
- **Perdas da etapa:** oportunidades distintas perdidas nela no período. **Taxa de perda dos entrantes:** apenas perdidas que também entraram nessa etapa no período / entrantes.
- **Permanência média:** soma do tempo de todas as visitas à etapa, até o corte, de cada oportunidade entrante no período; média entre essas oportunidades. Não é média somente das saídas nem previsão de fechamento.
- **Paradas:** oportunidades abertas há pelo menos sete dias corridos sem mudança de etapa. Isso não significa ausência de conversas.
- **Propostas abertas:** valor da última oferta por oportunidade aberta, respeitando plano. Potencial sem garantia de contratação.

Conversão da coorte de leads fica separada dessas duas visões. Onboarding e retenção permanecem no pipeline operacional e têm indicadores próprios.

## Objeções e perdas

Objeções utilizam eventos `objection` e suas categorias; contam interações registradas, podendo haver mais de uma por oportunidade. Perdas utilizam o último evento `opportunity.lost` de cada oportunidade no período. Para encerramentos antigos feitos pela cadência sem esse evento, utiliza-se `LOST`, `closedAt` e `lossReason`, sem alterar o histórico operacional.

Etapa e plano são recuperados da movimentação/última oferta na data de perda. Canal utiliza o cadastro atual do contato. Motivos de perda livres são preservados exatamente, sem categorização automática inventada. Participação = quantidade do grupo / total do relatório. Categorias estruturadas de objeção já existentes permanecem disponíveis. Um registro de objeção não é contado como venda perdida.

## Prioridades e diagnóstico explícito

Prioridade, depois data: 0 sem próxima ação; 1 follow-ups atrasados, ofertas sem acompanhamento no prazo, vencimentos e renovações atingidas; 2 oportunidades paradas e onboarding incompleto; 3 respostas aguardadas; 4 recebimentos pendentes sem prazo financeiro. Um registro pode justificar mais de um alerta, com explicações distintas. Sem pontuação preditiva.

Alertas comerciais não incentivam contato com leads arquivados ou bloqueados. Alertas administrativos/financeiros permanecem acessíveis; todas as operações continuam sujeitas às restrições dos serviços existentes.

Observações automáticas:

| Regra | Limite e ação sugerida |
| --- | --- |
| Leads acumulados abaixo do mínimo da meta vigente | Não declara fracasso antes do fim do período; revisar aquisição e dias restantes. |
| Canal acima de 60% dos leads | Mostra numerador/denominador; menos de 20 leads é amostra insuficiente. Rever distribuição de esforço. |
| Algum follow-up atrasado | Mostra quantidade; revisar tarefas e resultados. |
| Ofertas abaixo de 50% do volume qualificado, com ao menos 10 qualificados | Razão de volumes distintos, não conversão; revisar propostas pendentes. |
| Vencimento em até sete dias sem sucessor e sem tarefa de renovação pendente | Revisar contrato e programar ação autorizada. |
| Ao menos cinco contratos no período com saldo agregado ≥50% do valor contratado | Compara os mesmos contratos e pagamentos até o corte; não presume inadimplência. Conferir lançamentos e condições. |

Todas mostram números, limiares, limites e ação operacional. Nenhuma inventa causas.

## Metas, simulador e revisão semanal

`CommercialTarget` foi ampliada, preservando as referências iniciais sem período presumido. Novas metas recebem início/fim, mínimo/máximo, canal opcional e título. Indicadores: leads, qualificados, ofertas, novas vendas, contratado inicial, recebido líquido, contratado em renovação e participação de canal. Metas financeiras são opcionais.

Edições criam novas linhas vinculadas por `supersedesId`; não atualizam versões antigas. Sobreposição do mesmo indicador/canal e revisões concorrentes são rejeitadas. Para outro período/indicador, cria-se uma meta nova. Histórico apresenta a configuração de cada versão e o resultado **atualizado** daquele período, explicitamente identificado. O progresso visual chega ao mínimo; os limites mínimo/máximo permanecem visíveis. Referências iniciais: 20 leads; 12–15 qualificados; 8–12 ofertas; 2–4 vendas; R$ 1.000–2.000 de novas vendas; participação 40/40/20.

Simulador sem gravação de resultados reais:

1. Meta inicial líquida de estimativas de renovação = `max(0, meta total − renovações estimadas)`.
2. Vendas necessárias = `ceil(meta inicial / ticket esperado)`.
3. Leads = `ceil(vendas / (conversão estimada / 100))`.
4. Meta semanal = `ceil(total × min(7, dias disponíveis) / dias disponíveis)`.
5. Ticket deve ser positivo; conversão maior que zero e até 100%; dias inteiros positivos. Estimativas não garantem resultado.

Revisão semanal começa na segunda-feira; sexta-feira mantém o lembrete operacional. Compara os mesmos dias da semana anterior quando a semana atual é parcial. Salva os seis campos solicitados, fórmulas v1, data de corte, valores, explicações, evidências, denominadores, comparação, perdas e alertas em JSON. Uma revisão por negócio/semana, imutável; períodos em andamento são marcados como parciais. O período pode ser escolhido antes de salvar. Links para registros mostram o estado atual, enquanto os valores e nomes capturados permanecem preservados. Essa captura intencional de diagnóstico é a exceção solicitada à não duplicação de fatos: não alimenta cálculos do dashboard.

## Migração e integridade

Migração `20261202160000_intelligence`:

- Amplia `CommercialTarget` com término, canal, título, data de criação e autorreferência de versão; substitui unicidade negócio/indicador por histórico versionado.
- Cria `WeeklyReview`, com unicidade negócio/início da semana, JSON de evidências/observações e autor.
- Índices em datas de contatos, movimentações, contratos/vencimentos, pagamentos e metas.
- Restrições de limites de meta e duração de revisão; triggers impedem atualização/exclusão de versões de metas e revisões. Demais tabelas e registros comerciais permanecem intactos.
- Referências de canal e de versão são verificadas no serviço, com escopo de negócio; concorrência serializada pelo registro do negócio.

Antes da migração, backup físico com PostgreSQL parado e SHA-256 de **1.885 arquivos** conferidos. Cópia e metadados permanecem em `.local/backups`, ignorados pelo Git. Isso não substitui teste de restauração, reservado à Fase 6.

## Validação e evidências

Base controlada em `tests/fixtures/intelligence.ts`, gravada somente em `crm_e2e` por `scripts/verify-intelligence.ts`. Valores esperados definidos previamente: quatro leads no período, dois qualificados, três oportunidades com oferta, três novas vendas e uma renovação; conversão do período 75%, coorte 50%, fechamento 2/3, ticket R$ 162,50, contratado R$ 650,00, recebido líquido R$ 130,00, estornos R$ 20,00, saldo R$ 620,00, renovação 100% e quatro clientes ativos. Há leads antigos, retorno de etapa, oferta repetida, renovação antecipada, objeção sem perda e perda antiga sem evento normalizado.

| Validação solicitada | Cobertura |
| --- | --- |
| 1–4 Contagens e separação de vendas | Fixture, testes unitários, consulta real e comparação de evidências |
| 5–8 Conversões, fechamento e ticket | Coortes, razão acima de 100%, taxas, ticket filtrado por tipo |
| 9–12 Contratado, líquido, estorno e saldo | Valores esperados e soma dos lançamentos individuais |
| 13 Renovação | Sucessor antecipado atribuído ao original, cliente sem duplicação |
| 14 Canais | Contagem, origem histórica, coorte e amostra |
| 15 Funil | Retornos deduplicados, avanço e permanência |
| 16 Perdas | Motivo final separado da objeção, compatibilidade com cadência anterior |
| 17–18 Períodos e comparação | Presets, Fortaleza, intervalos equivalentes, datas inválidas, zero anterior |
| 19–20 Metas e histórico | Criação/edição no navegador, versões, concorrência lógica, sobreposição e imutabilidade no banco |
| 21 Simulador | Fórmulas e parâmetros inválidos; fluxo no navegador |
| 22 Revisão semanal | Persistência, captura imutável após novo cadastro, duplicidade de semana e acesso |
| 23 Alertas | Atrasos, bloqueio de contato e central com acesso aos registros |
| 24–25 Zero e ausência | Null em taxas sem base; contagens/somas zero; nenhum Infinity/NaN |
| 26 Isolamento | Fonte de outro negócio, canal indevido, meta de outro negócio, anônimo bloqueado |
| 27 Responsividade | Desktop 1440 e viewport móvel 390, rotas e gráficos sem overflow horizontal |
| 28 Regressão | Suítes de Fundação, Gestão comercial, Produtividade e Clientes; integrações e novo processo |

Comandos: `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`, `npm run test:restart`, `npm run test:commercial`, `npm run test:productivity`, `npm run test:clients`, `npm run test:intelligence`. E2E recria **somente** `crm_e2e`; executar as integrações depois dele. Capturas locais ignoradas pelo Git: `.local/screenshots/phase5-desktop.png` e `phase5-mobile.png`.

### Resultado do fechamento

| Verificação executada | Resultado |
| --- | --- |
| TypeScript (`npm run typecheck`) | Aprovado |
| Vitest (`npm test`) | 55 testes aprovados em cinco arquivos, incluindo regressão das quatro fases |
| Build de produção | Aprovado; novas rotas geradas |
| Playwright (`npm run test:e2e`) | Cinco jornadas aprovadas: fundação, comercial, produtividade, clientes e inteligência |
| Integrações comercial, produtividade e clientes | Aprovadas |
| Integração de inteligência | Valores controlados, evidências, isolamento e imutabilidade aprovados |
| Novo processo (`npm run test:restart`) | Autenticação e persistência das cinco fases aprovadas, incluindo versões de metas e revisão salva |
| `npm audit --omit=dev` | Zero vulnerabilidades reportadas |
| `git diff --check` | Sem erros de whitespace |
| Banco operacional | Dez migrações concluídas; zero inconsistências em 11 grupos verificados, em transação somente leitura |
| Aplicação local | `/api/health` com HTTP 200 e status `ok` |

Foram corrigidos durante a validação: um seletor de teste ambíguo com o anunciador do Next.js, contenção de largura em telas pequenas, comparação monetária absoluta, identificação de semana parcial até o fim do domingo e fechamento pelo instante de confirmação (evitando excluir oferta e venda do mesmo dia por causa da meia-noite da data contratual). Os cenários aplicáveis foram novamente verificados. Capturas aguardam o conteúdo e os gráficos carregados.

A conferência operacional não encontrou novos contatos, oportunidades, contratos, vendas, pagamentos ou revisões demonstrativas; as cinco metas iniciais foram preservadas. Relatório local sem valores pessoais: `.local/phase5-integrity.json`. Também foram examinados 154 arquivos rastreados/candidatos: nenhum valor de segredo do ambiente, chave privada ou arquivo de backup foi identificado. Uma coincidência de texto institucional com o nome cadastrado do negócio foi revisada manualmente no login preexistente, sem alteração nesta fase. Dados sintéticos e a senha fictícia dos testes ficam exclusivamente no código de testes e no banco isolado; `.env`, `.local`, capturas, banco e artefatos permanecem ignorados pelo Git.

## Limitações transparentes

- Móvel validado em viewport de navegador, sem aparelho físico. Publicação, restauração isolada e preparação de produção permanecem na Fase 6.
- Agregações são feitas no servidor sobre os registros do negócio em snapshot consistente, sem N+1 por card e sem truncar o conjunto. Ainda não há paginação analítica/SQL agregado para bases de grande volume; esse cenário necessita medição antes de escala.
- Posições são atuais. Datas de negócio informadas retroativamente podem alterar relatórios recalculados. Revisões salvas preservam seu diagnóstico.
- Não se reconstrói qualificação sem histórico, nem passagem por etapas puladas. Perdas antigas de cadência posteriormente reabertas, sem evento de perda e sem `closedAt`, não podem ser recuperadas com segurança; não são inventadas.
- Mudanças de canal de um contato afetam a análise retrospectiva de aquisição/perdas; origem das contratações continua histórica.
- Objeções livres antigas em texto do perfil não recebem categoria inventada; relatórios estruturados usam eventos de objeção existentes desde a Fase 4.
- Sem juros, fluxo de caixa projetado, impostos, lucro, CAC/ROI/ROAS, inadimplência presumida ou MRR fictício.
- Persistem os avisos já conhecidos de depreciação da combinação Prisma/pg e de cores no runner; não motivaram alteração incompatível de dependências.

O versionamento final foi autorizado explicitamente após a aprovação da Fase 5. Consulte `CHECKPOINT-FASE-5.md` para o registro de fechamento. O início da Fase 6 depende de um novo prompt específico de implementação.
