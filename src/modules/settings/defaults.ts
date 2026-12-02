export const initialPlans = [
  { code: "monthly", name: "Mensal", priceCents: 27500, durationMonths: 1 },
  { code: "quarterly", name: "Trimestral", priceCents: 50000, durationMonths: 3 },
];

export const initialChannels = [
  { code: "referral", name: "Indicação", targetPercent: 40 },
  { code: "instagram", name: "Instagram", targetPercent: 40 },
  { code: "outbound", name: "Prospecção ativa", targetPercent: 20 },
  { code: "other", name: "Outros", targetPercent: null },
];

export const initialStages = [
  ["acquisition", "Aquisição"], ["capture", "Captação"],
  ["qualification", "Qualificação"], ["diagnosis", "Diagnóstico"],
  ["presentation", "Apresentação"], ["closing", "Fechamento"],
  ["onboarding", "Onboarding"], ["retention", "Retenção"],
].map(([code, name], position) => ({ code, name, position }));

export const initialOptions = [
  ...["Emagrecimento", "Redução de gordura corporal", "Hipertrofia", "Desenvolvimento de glúteos e pernas", "Ganho de força", "Definição muscular", "Melhora da saúde", "Organização da rotina de treinamento", "Outros"].map((label, position) => ({ kind: "objective", code: `objective_${position}`, label, position })),
  ...["Financeira", "Falta de confiança", "Falta de clareza", "Falta de prioridade", "Momento inadequado", "Outras"].map((label, position) => ({ kind: "objection", code: `objection_${position}`, label, position })),
];

export const initialTargets = [
  { metric: "leads", minimum: 20, maximum: 20 },
  { metric: "qualified", minimum: 12, maximum: 15 },
  { metric: "offers", minimum: 8, maximum: 12 },
  { metric: "sales", minimum: 2, maximum: 4 },
  { metric: "contracted_cents", minimum: 100000, maximum: 200000 },
];
