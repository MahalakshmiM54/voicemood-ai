// src/ai/flows/handle-ambiguous-questions.ts
'use server';

/**
 * @fileOverview Handles ambiguous user questions by prompting for clarification.
 *
 * - handleAmbiguousQuestion - A function that processes a potentially ambiguous question and returns a clarifying question or an answer.
 * - HandleAmbiguousQuestionInput - The input type for the handleAmbiguousQuestion function.
 * - HandleAmbiguousQuestionOutput - The return type for the handleAmbiguousQuestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HandleAmbiguousQuestionInputSchema = z.object({
  question: z.string().describe('The user question.'),
});
export type HandleAmbiguousQuestionInput = z.infer<typeof HandleAmbiguousQuestionInputSchema>;

const HandleAmbiguousQuestionOutputSchema = z.object({
  response: z.string().describe('The bot response, which can be a clarifying question or an answer.'),
});
export type HandleAmbiguousQuestionOutput = z.infer<typeof HandleAmbiguousQuestionOutputSchema>;

export async function handleAmbiguousQuestion(input: HandleAmbiguousQuestionInput): Promise<HandleAmbiguousQuestionOutput> {
  return handleAmbiguousQuestionFlow(input);
}

const handleAmbiguousQuestionPrompt = ai.definePrompt({
  name: 'handleAmbiguousQuestionPrompt',
  input: {schema: HandleAmbiguousQuestionInputSchema},
  output: {schema: HandleAmbiguousQuestionOutputSchema},
  prompt: `You are a helpful and patient AI assistant. If the user asks a question that is ambiguous, do not attempt to answer it directly. Instead, ask a clarifying question to help the user narrow down their request.

User Question: {{{question}}}

Clarifying Question/Answer:`, // Shorter prompt for brevity
});

const handleAmbiguousQuestionFlow = ai.defineFlow(
  {
    name: 'handleAmbiguousQuestionFlow',
    inputSchema: HandleAmbiguousQuestionInputSchema,
    outputSchema: HandleAmbiguousQuestionOutputSchema,
  },
  async input => {
    const {output} = await handleAmbiguousQuestionPrompt(input);
    return output!;
  }
);
