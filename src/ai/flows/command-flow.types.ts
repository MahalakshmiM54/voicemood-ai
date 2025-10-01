// src/ai/flows/command-flow.types.ts
import { z } from 'zod';

export const CommandBotInputSchema = z.object({
  query: z.string().describe("The user's query or command."),
});
export type CommandBotInput = z.infer<typeof CommandBotInputSchema>;

export const CommandBotOutputSchema = z.object({
  action: z.enum(['open_url', 'text']).describe('The action to perform.'),
  url: z.string().optional().describe('The URL to open, if action is "open_url".'),
  reply: z.string().optional().describe('The text reply, if action is "text".'),
});
export type CommandBotOutput = z.infer<typeof CommandBotOutputSchema>;
