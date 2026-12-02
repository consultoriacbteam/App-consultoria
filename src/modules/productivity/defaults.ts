export const messageCategories = {
  FIRST_CONTACT: "Primeiro contato", QUALIFICATION: "Qualificação", DIAGNOSIS: "Diagnóstico", PRESENTATION: "Apresentação da consultoria",
  FOLLOWUP_2: "Follow-up D+2", FOLLOWUP_5: "Follow-up D+5", FOLLOWUP_7: "Follow-up D+7", FOLLOWUP_14: "Follow-up D+14",
  OBJECTION: "Tratamento de objeções", REFERRAL: "Solicitação de indicação",
} as const;
export const initialMessages = [
  { category: "FIRST_CONTACT", body: "Oi, {nome}! Tudo bem? Obrigado pelo interesse na {negocio}. Me conta: o que você gostaria de melhorar na sua rotina de treinamento?" },
  { category: "QUALIFICATION", body: "{nome}, para entender melhor seu momento, como está sua rotina de treinos hoje? Qual é a sua principal dificuldade?" },
  { category: "DIAGNOSIS", body: "{nome}, pelo que conversamos, gostaria de entender melhor o que está dificultando seu progresso. O que seria mais importante resolver primeiro?" },
  { category: "PRESENTATION", body: "{nome}, podemos conversar sobre o funcionamento da consultoria e os planos disponíveis? Quero esclarecer suas dúvidas para você avaliar com tranquilidade." },
  { category: "FOLLOWUP_2", body: "Oi, {nome}! Ficou alguma dúvida sobre o que conversamos? Estou à disposição para esclarecer." },
  { category: "FOLLOWUP_5", body: "{nome}, como você está? Queria retomar nossa conversa e saber se a consultoria faz sentido para o seu momento atual." },
  { category: "FOLLOWUP_7", body: "Oi, {nome}! Você conseguiu avaliar a proposta? Pode me contar como está sua decisão, sem compromisso." },
  { category: "FOLLOWUP_14", body: "Oi, {nome}! Gostaria de saber se faz sentido retomarmos nossa conversa neste momento. Se preferir deixar para depois, tudo bem." },
  { category: "OBJECTION", body: "Entendo, {nome}. Obrigado por compartilhar isso. O que você precisaria esclarecer para avaliar a proposta com mais segurança?" },
  { category: "REFERRAL", body: "{nome}, se você conhecer alguém que tenha interesse em conversar sobre a consultoria, pode compartilhar meu contato. Obrigado pela confiança!" },
].map(item => ({ ...item, title: messageCategories[item.category as keyof typeof messageCategories], seedKey: item.category }));
export const cadenceSteps = [
  { day: 2, title: "Esclarecimento de dúvidas", category: "FOLLOWUP_2" },
  { day: 5, title: "Retomada personalizada", category: "FOLLOWUP_5" },
  { day: 7, title: "Verificação de decisão", category: "FOLLOWUP_7" },
  { day: 14, title: "Reabertura da conversa", category: "FOLLOWUP_14" },
] as const;
export const routineItems = [
  { code: "qualify", title: "Responder e qualificar leads", minutes: 30 },
  { code: "followup", title: "Realizar follow-ups", minutes: 15 },
  { code: "prospect", title: "Relacionamento e prospecção", minutes: 20 },
] as const;
export const taskKinds = { MANUAL: "Atividade comercial", FOLLOW_UP: "Follow-up", CALL: "Ligação", DIAGNOSIS: "Diagnóstico", OTHER: "Outra atividade" } as const;
