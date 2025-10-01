'use server';

/**
 * @fileOverview An AI agent that analyzes the sentiment of a user's message.
 *
 * - analyzeSentiment - A function that analyzes the sentiment of a user's message.
 * - AnalyzeSentimentInput - The input type for the analyzeSentiment function.
 * - AnalyzeSentimentOutput - The return type for the analyzeSentiment function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnalyzeSentimentInputSchema = z.object({
  message: z.string().describe('The user message to analyze.'),
});
export type AnalyzeSentimentInput = z.infer<typeof AnalyzeSentimentInputSchema>;

const SentimentEnum = z.enum(['Calm', 'Anxious/Urgent', 'Confused', 'Neutral']);
export type Sentiment = z.infer<typeof SentimentEnum>;

const AnalyzeSentimentOutputSchema = z.object({
  sentiment: SentimentEnum.describe(
    "The sentiment of the user's message. Choose from: Calm, Anxious/Urgent, Confused, Neutral."
  ),
});
export type AnalyzeSentimentOutput = z.infer<typeof AnalyzeSentimentOutputSchema>;

export async function analyzeSentiment(
  input: AnalyzeSentimentInput
): Promise<AnalyzeSentimentOutput> {
  return analyzeSentimentFlow(input);
}

const prompt = ai.definePrompt({
  name: 'analyzeSentimentPrompt',
  input: {schema: AnalyzeSentimentInputSchema},
  output: {schema: AnalyzeSentimentOutputSchema},
  prompt: `Analyze the sentiment of the user's message and classify it into one of the following categories: Calm, Anxious/Urgent, Confused, Neutral.

  - **Calm**: User is asking for information or explanation in a neutral or positive tone.
  - **Anxious/Urgent**: User is expressing stress, urgency, or frustration. Keywords: "stressed", "deadline", "crashing", "immediately", "help!".
  - **Confused**: User is expressing uncertainty or lack of understanding. Keywords: "unsure", "how to", "what are", "don't know".
  - **Neutral**: The message doesn't fit into the other categories.

  User Message:
  {{{message}}}
  `,
});

const analyzeSentimentFlow = ai.defineFlow(
  {
    name: 'analyzeSentimentFlow',
    inputSchema: AnalyzeSentimentInputSchema,
    outputSchema: AnalyzeSentimentOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
