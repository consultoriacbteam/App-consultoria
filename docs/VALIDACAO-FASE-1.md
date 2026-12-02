# Validação da Fase 1

Executada em 01/12/2026, no Windows, Node.js 24.12.0 e PostgreSQL 17.12 local.

## Resultados

- Compilação de produção Next.js concluída.
- Verificação TypeScript sem erros.
- Quatro testes unitários aprovados: parâmetros do prompt, moeda/fuso, validação de dados e senha/e-mail.
- Cenário E2E aprovado no Microsoft Edge: acesso privado, cadastro público bloqueado, token inválido rejeitado, criação de proprietário, hash de senha, fechamento do primeiro acesso, credencial incorreta, login, sessão restaurada, edição persistente/auditada, oito áreas de navegação, mobile 390px, logout e limitação de tentativas.
- Reinício da aplicação validado por um novo processo: autenticação com credenciais existentes e leitura do nome salvo no PostgreSQL.
- Capturas de desktop e mobile inspecionadas visualmente em `.local/screenshots` (dados exclusivamente de teste).
- Auditoria npm sem vulnerabilidades após fixar a dependência transitiva `effect` em 3.22.5. O override evita a versão vulnerável trazida pela configuração do Prisma.
- Duas migrações aplicadas: schema da fundação e restrições de integridade.
- `.env`, dados PostgreSQL e link de primeiro acesso excluídos do Git.

## Separação de dados

O banco operacional é `crm`; testes usam exclusivamente `crm_e2e`. Nenhum usuário, lead, cliente ou venda de demonstração foi criado no banco operacional. Os parâmetros iniciais serão gravados quando o proprietário concluir o primeiro acesso.

## Limites desta validação

Não houve implantação pública, teste em aparelhos físicos ou validação de e-mail SMTP. A persistência foi verificada após reinício do processo da aplicação, não após desligamento físico do computador. Backup/restauração, recuperação de senha e módulos comerciais continuam nas fases previstas.

## Comandos reproduzíveis

```powershell
npm run db:migrate
npm run typecheck
npm test
npm run build
npm run test:e2e
npm run test:restart
npm audit
```

Os testes E2E precisam do PostgreSQL local ativo e de build atualizado. O teste de reinício depende do cenário E2E concluído.
