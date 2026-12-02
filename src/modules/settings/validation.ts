import { z } from "zod";

export const businessSchema = z.object({
  name: z.string().trim().min(2, "Informe ao menos 2 caracteres.").max(100),
  professionalName: z.string().trim().min(2, "Informe seu nome.").max(100),
  version: z.coerce.number().int().positive(),
});

export const setupSchema = businessSchema.omit({ version: true }).extend({
  email: z.email("Informe um e-mail válido.").trim().toLowerCase(),
  password: z.string().min(12, "Use pelo menos 12 caracteres.").max(128),
  token: z.string().min(32).max(256),
});
