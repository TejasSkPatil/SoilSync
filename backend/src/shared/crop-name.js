import { z } from 'zod';

export const cropNameSchema = z.string().trim().min(1).max(80)
  .regex(/^[\p{L}\p{M}\p{N} .,'’()&/-]+$/u)
  .regex(/\p{L}/u)
  .refine(name => !/^(other( crop)?|unknown)$/i.test(name), 'Enter the crop name.');
