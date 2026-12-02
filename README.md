# Consultoria CRM

Aplicação comercial para uma consultoria online de treinamento. Implementação organizada por fases. A entrega atual inclui **Fundação, Gestão comercial, Produtividade, Vendas/Clientes e Inteligência comercial (fases 1 a 5)**. A Fase 5 foi aprovada. O fechamento e a referência do commit estão em [docs/CHECKPOINT-FASE-5.md](docs/CHECKPOINT-FASE-5.md). A Fase 6 aguarda seu prompt específico de implementação.

A Fase 4 foi aprovada. Consulte [docs/FASE-4.md](docs/FASE-4.md) para a implementação e [docs/CHECKPOINT-FASE-4.md](docs/CHECKPOINT-FASE-4.md) para o fechamento, regressões, integridade do banco e identificador do commit. A Fase 5 está documentada em [docs/FASE-5.md](docs/FASE-5.md), incluindo fórmulas, filtros, evidências, alterações no banco e validação. Restauração isolada de backup, teste em aparelho móvel físico e preparação para publicação segura estão previstos na Fase 6.

## Stack

Next.js 16, React 19, TypeScript, Tailwind CSS, PostgreSQL 17, Prisma 7, Better Auth e Recharts. Prisma 7 foi fixado por compatibilidade com o adaptador do Better Auth. Dependências exatas no `package-lock.json`.

## Execução local (Windows)

Pré-requisito: Node.js 24.12 ou versão compatível com as dependências, npm e Git.

```powershell
npm ci
npm run local:prepare
```

O segundo comando cria `.env` com segredos aleatórios, apenas se o arquivo ainda não existir. Não compartilhe esse arquivo.

Em um terminal, mantenha o PostgreSQL executando:

```powershell
npm run db:dev
```

Em outro terminal:

```powershell
npm run db:migrate
npm run owner:setup
npm run dev
```

Abra `.local/Primeiro acesso.url` no Windows. Cadastre nome, negócio, e-mail e senha de pelo menos 12 caracteres. O provisionamento é fechado automaticamente depois da primeira conta. Depois, acesse http://localhost:3000/login.

O banco é PostgreSQL real, com arquivos em `.local/postgres`. Esse diretório e `.env` estão excluídos do Git. Não apague `.local/postgres` para atualizar o sistema. O servidor de desenvolvimento e o banco escutam apenas no computador local.

Depois da instalação, `npm run local:start` inicia banco e aplicação em segundo plano no Windows, sem abrir janelas adicionais. Logs ficam em `.local`. O comando reutiliza serviços já presentes nas portas locais; se houver outro programa usando essas portas, encerre o conflito antes de executar.

O pacote de inicialização do PostgreSQL tem sufixo beta na versão; o binário utilizado é PostgreSQL 17.12. Seu uso é restrito ao desenvolvimento. Em produção, use PostgreSQL gerenciado.

## Funcionalidades desta fase

- Primeiro acesso protegido por token de uso único lógico, serializado no banco.
- Senhas com hash da biblioteca, sessão persistente, cadastro público desativado e limite de tentativas.
- Autorização no servidor, vinculando conta e negócio.
- Layout responsivo e navegação entre módulos operacionais, relatórios, metas e revisão semanal.
- Dados básicos do negócio editáveis, persistidos com auditoria e controle de concorrência.
- Planos, etapas, origens, objetivos, categorias de objeções e metas iniciais reais.
- Valores BRL, datas pt-BR e fuso America/Fortaleza.

## Gestão comercial — Fase 2

- Cadastro rápido com nome, origem, prioridade, etapa e próxima ação com prazo. Campos complementares de identificação, aquisição, qualificação e negociação.
- Lista com busca por nome/telefone e filtros de origem, prioridade, etapa, situação e período de entrada; paginação de 25 oportunidades.
- Identificação de possíveis duplicados por telefone normalizado e e-mail, com confirmação explícita para salvar mesmo assim.
- Perfil com observações, interações, último contato derivado do histórico, ofertas apresentadas e registro das movimentações.
- Pipeline com oito colunas, contagem e valor por etapa, arrastar e soltar e alternativa por seletor de etapa no card. Onboarding/retenção exigem venda e são atualizados pelo acompanhamento da cliente.
- Próxima ação persistida como tarefa, conclusão com resultado e criação atômica da ação seguinte. Central de tarefas e cadências automáticas disponíveis desde a Fase 3.
- Registro manual de interações e observações por diálogo nas telas principais, e abertura manual do WhatsApp pelo perfil.
- Perda exige motivo e cancela tarefas pendentes. Pedido de não contato impede reabertura e oculta o atalho comercial de WhatsApp.
- Exclusão operacional por arquivamento confirmado, com histórico preservado e restauração exigindo nova ação. Exclusão definitiva permanece no escopo de proteção de dados da Fase 6.
- Proteção contra edição concorrente e repetição de cadastro/interação. Autorização no servidor e validação das referências por negócio.

Na edição, uma nova apresentação cria outro registro de oferta, preservando o valor e o nome de plano anteriores. Mover para Apresentação, por si só, não inventa uma proposta nem confirma pagamento.

## Produtividade e clientes — Fases 3 e 4

- `/tarefas`: tarefas comerciais, onboarding e renovação; `/mensagens`: biblioteca editável e comunicação manual.
- `/vendas`: contratações, pesquisa e filtros; `/vendas/nova`: confirmação transacional de uma oportunidade.
- `/clientes`: cadastro único por contato, contratos e histórico de relacionamento.
- `/contratos`: vigência, valores históricos, recebimentos, estornos, checklist de sete etapas e renovação.
- `/renovacoes`: lembretes persistentes e resultado do contato, sem mensagens automáticas.
- Configurações permitem editar planos e antecedência de renovação. Alterações de preço não modificam contratos anteriores.

Detalhes, regras financeiras, backup anterior à migração e matriz de validação estão em `docs/FASE-4.md`.

## Dashboard e inteligência — Fase 5

- `/dashboard` e `/relatorios`: visão executiva, prioridades, aquisição/conversão, finanças, clientes/retenção e metas. Reutilizam a produtividade diária existente.
- Filtros de período, canal, plano e tipo, conforme a natureza do indicador; corte em Fortaleza.
- Coortes, histórico do funil, objeções/perdas, gráficos e acesso aos registros de cada cálculo.
- `/metas`: metas por período/canal com versões preservadas e simulador separado dos resultados reais.
- `/revisao-semanal`: diagnóstico manual com indicadores, comparação e evidências imutáveis.
- Sem dados demonstrativos no banco operacional, previsões arbitrárias ou serviços externos de IA.

Consulte [FASE-5.md](docs/FASE-5.md) antes de interpretar métricas: razão do período pode exceder 100%; saldo não é inadimplência; equivalente mensal não é receita recorrente garantida.

## Banco e migrações

As migrações estão em `prisma/migrations`. Use `npm run db:migrate` para aplicar migrações existentes. Alterações futuras no schema devem gerar uma nova migração, revisada antes de aplicação. Não use `db push` no banco operacional.

As tabelas cobrem autenticação, negócio, permissão, parâmetros, auditoria, leads, oportunidades, ações, eventos, movimentações, ofertas, cadências, mensagens, clientes, vendas, contratos e recebimentos. Todos os acessos de negócio derivam o identificador da sessão autenticada, nunca de um campo fornecido pelo navegador.

Os parâmetros são criados na mesma transação do primeiro cadastro. Não há seed com leads/clientes/vendas fictícios. Preços: mensal R$ 275,00 e trimestral R$ 500,00. Metas preservam intervalos e não têm início presumido.

## Verificações

```powershell
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run test:restart
npm run test:commercial
npm run test:productivity
npm run test:clients
npm run test:intelligence
```

Os testes de navegador utilizam banco isolado `crm_e2e`, no mesmo PostgreSQL local, e nunca devem apontar para o banco operacional. Leia `tests/e2e` e a configuração antes de executá-los em outro ambiente.

O teste de reinicialização deve ser executado após o E2E e um build válido. Ele inicia um novo processo, autentica a conta do banco de testes e confirma a recuperação dos dados gravados.

## Variáveis de ambiente

Veja `.env.example`. `DATABASE_URL`, `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `APP_URL` e `SETUP_TOKEN` são necessários. `APP_URL` e `BETTER_AUTH_URL` devem indicar a mesma origem. `CRON_SECRET` e SMTP estão reservados para etapas posteriores; ainda não ativam funcionalidades.

Recuperação de senha por e-mail não está ativa nesta fase. Não existe disparo comercial automático.

## Produção e operação

Esta entrega é local, sem publicação. Antes de produção: provisionar PostgreSQL independente, configurar HTTPS e URLs, novos segredos, backup automatizado e recuperação de acesso. O servidor de produção pode ser executado após `npm run build`; adapte o bind de rede à hospedagem escolhida. Não exponha o banco local à internet.

Exportação CSV, rotinas operacionais de backup/restauração e integrações seguem nas fases previstas. A Fase 4 já programa lembretes persistentes de renovação na confirmação do contrato. CSV não substitui backup do banco. A conformidade de proteção de dados também depende das práticas do responsável pelo negócio.

## Evolução

Consulte `docs/FASES.md`, `docs/FASE-2.md`, `docs/FASE-3.md`, `docs/FASE-4.md`, `docs/FASE-5.md` e `docs/requisitos-originais.txt`. O CRM completo só será considerado entregue após as seis fases e os critérios de aceitação do prompt.
