
'use server';

/**
 * @fileOverview A command-driven chatbot that understands user queries and special triggers.
 *
 * - commandBot - A function that processes user input and returns a structured command or a text reply.
 * - CommandBotInput - The input type for the commandBot function.
 * - CommandBotOutput - The return type for the commandBot function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

export const CommandBotInputSchema = z.object({
  query: z.string().describe('The user\'s query or command.'),
});
export type CommandBotInput = z.infer<typeof CommandBotInputSchema>;

export const CommandBotOutputSchema = z.object({
  action: z.enum(['open_url', 'text']).describe('The action to perform.'),
  url: z.string().optional().describe('The URL to open, if action is "open_url".'),
  reply: z.string().optional().describe('The text reply, if action is "text".'),
});
export type CommandBotOutput = z.infer<typeof CommandBotOutputSchema>;

export async function commandBot(input: CommandBotInput): Promise<CommandBotOutput> {
  return commandBotFlow(input);
}

const prompt = ai.definePrompt({
  name: 'commandBotPrompt',
  input: { schema: CommandBotInputSchema },
  output: { schema: CommandBotOutputSchema },
  prompt: `You are a chatbot that understands normal user queries and special "command triggers".

Rules:
1. If the user asks to open an app/website (like YouTube, Spotify, Google, Netflix, Instagram, etc.),
   respond ONLY in JSON format:
   {"action":"open_url","url":"<valid_link_here>"}

2. If the user asks to search something (like "search AI projects" or "youtube search Tamil songs"),
   return JSON with the appropriate search link.
   Example: {"action":"open_url","url":"https://www.youtube.com/results?search_query=Tamil+songs"}

3. If the user says "play song" or "song add pannu",
   open Spotify: {"action":"open_url","url":"https://www.spotify.com"}

4. If the command is not recognized, OR it is a normal question,
   return JSON as text:
   {"action":"text","reply":"<your normal chatbot answer>"}

Examples:
- User: "macha go to youtube"
  Bot: {"action":"open_url","url":"https://www.youtube.com"}

- User: "macha play tamil song"
  Bot: {"action":"open_url","url":"https://www.spotify.com"}

- User: "macha search machine learning project"
  Bot: {"action":"open_url","url":"https://www.google.com/search?q=machine+learning+project"}

- User: "macha enaku ML project idea kudu"
  Bot: {"action":"text","reply":"Macha, churn prediction or driver drowsiness detection try pannu!"}

User query: {{{query}}}
`,
});

const commandBotFlow = ai.defineFlow(
  {
    name: 'commandBotFlow',
    inputSchema: CommandBotInputSchema,
    outputSchema: CommandBotOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    if (!output) {
      return {
        action: 'text',
        reply: "I'm sorry, I couldn't process that. Can you try again?",
      };
    }
    return output;
  }
);
