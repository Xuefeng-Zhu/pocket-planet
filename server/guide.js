import { z } from 'zod'
const text = (max) =>
  z
    .string()
    .trim()
    .min(1)
    .max(max)
    .regex(/^[^<>\x00-\x1f]*$/)
const choices = z.array(text(55)).min(2).max(4)
export const item = z
  .object({
    name: text(24),
    info: text(380),
    clue: text(110).optional().catch(undefined),
    source: z.number().int().nonnegative(),
    model: z.enum([
      'peak',
      'tower',
      'pagoda',
      'shrine',
      'grove',
      'house',
      'whale',
      'boat',
      'beacon',
      'stall',
      'bowl',
    ]),
    first: z.enum(['note', 'activity']),
    activity: z.discriminatedUnion('kind', [
      z.object({
        kind: z.literal('Quiz'),
        question: text(150),
        answers: choices,
        correct: z.number().int().nonnegative(),
      }),
      z.object({
        kind: z.literal('Dial'),
        question: text(150),
        answers: choices,
        details: z.array(text(240)).min(2).max(4),
      }),
      z.object({ kind: z.literal('Puzzle'), question: text(150) }),
      z.object({
        kind: z.literal('Timeline'),
        question: text(150),
        answers: choices,
        details: z.array(text(240)).min(2).max(4),
      }),
      z.object({
        kind: z.literal('Lab'),
        question: text(150),
        input: text(30),
        output: text(30),
        rate: z.number().positive().max(1e6),
        unit: z.string().max(20),
      }),
    ]),
  })
  .refine(({ activity: a }) =>
    a.kind === 'Quiz'
      ? a.correct < a.answers.length
      : !a.details || a.answers.length === a.details.length,
  )

export const biome = z.enum(['orbit', 'reef', 'jurassic', 'neon', 'ice', 'market', 'sakura', 'custom'])
