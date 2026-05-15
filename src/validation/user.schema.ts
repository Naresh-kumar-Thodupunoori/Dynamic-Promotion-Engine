import { z } from 'zod';

export const CreateUserSchema = z.object({
  userId: z.string().min(1),
  signedUpAt: z.string().datetime(),
  email: z.string().email().optional(),
  displayName: z.string().min(1).optional(),
});

export type CreateUserInput = z.infer<typeof CreateUserSchema>;
