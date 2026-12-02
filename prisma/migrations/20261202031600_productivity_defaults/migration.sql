INSERT INTO "MessageTemplate" (id,"businessId",category,title,body,"seedKey","updatedAt")
SELECT gen_random_uuid()::text,b.id,v.category,v.title,v.body,v.category,CURRENT_TIMESTAMP
FROM "Business" b CROSS JOIN (VALUES
('FIRST_CONTACT', 'Primeiro contato', 'Oi, {nome}! Tudo bem? Obrigado pelo interesse na {negocio}. Me conta: o que você gostaria de melhorar na sua rotina de treinamento?'),
('QUALIFICATION', 'Qualificação', '{nome}, para entender melhor seu momento, como está sua rotina de treinos hoje? Qual é a sua principal dificuldade?'),
('DIAGNOSIS', 'Diagnóstico', '{nome}, pelo que conversamos, gostaria de entender melhor o que está dificultando seu progresso. O que seria mais importante resolver primeiro?'),
('PRESENTATION', 'Apresentação da consultoria', '{nome}, podemos conversar sobre o funcionamento da consultoria e os planos disponíveis? Quero esclarecer suas dúvidas para você avaliar com tranquilidade.'),
('FOLLOWUP_2', 'Follow-up D+2', 'Oi, {nome}! Ficou alguma dúvida sobre o que conversamos? Estou à disposição para esclarecer.'),
('FOLLOWUP_5', 'Follow-up D+5', '{nome}, como você está? Queria retomar nossa conversa e saber se a consultoria faz sentido para o seu momento atual.'),
('FOLLOWUP_7', 'Follow-up D+7', 'Oi, {nome}! Você conseguiu avaliar a proposta? Pode me contar como está sua decisão, sem compromisso.'),
('FOLLOWUP_14', 'Follow-up D+14', 'Oi, {nome}! Gostaria de saber se faz sentido retomarmos nossa conversa neste momento. Se preferir deixar para depois, tudo bem.'),
('OBJECTION', 'Tratamento de objeções', 'Entendo, {nome}. Obrigado por compartilhar isso. O que você precisaria esclarecer para avaliar a proposta com mais segurança?'),
('REFERRAL', 'Solicitação de indicação', '{nome}, se você conhecer alguém que tenha interesse em conversar sobre a consultoria, pode compartilhar meu contato. Obrigado pela confiança!')
) AS v(category,title,body)
ON CONFLICT ("businessId","seedKey") DO NOTHING;

CREATE UNIQUE INDEX "Cadence_one_active" ON "Cadence" ("opportunityId") WHERE status='ACTIVE';
ALTER TABLE "Cadence" ADD CONSTRAINT "Cadence_status_valid" CHECK (status IN ('ACTIVE','CANCELED','FINISHED'));
ALTER TABLE "CommercialTask" ADD CONSTRAINT "Task_version_positive" CHECK (version > 0);
ALTER TABLE "CommercialTask" ADD CONSTRAINT "Task_cadence_day" CHECK (("cadenceId" IS NULL AND "cadenceDay" IS NULL) OR ("cadenceId" IS NOT NULL AND "cadenceDay" IN (2,5,7,14)));
ALTER TABLE "MessageTemplate" ADD CONSTRAINT "Template_version_positive" CHECK (version > 0);
