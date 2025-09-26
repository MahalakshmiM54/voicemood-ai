'use server';

/**
 * @fileOverview A general knowledge question answering AI agent.
 *
 * - answerGeneralKnowledgeQuestion - A function that answers general knowledge questions.
 * - AnswerGeneralKnowledgeQuestionInput - The input type for the answerGeneralKnowledgeQuestion function.
 * - AnswerGeneralKnowledgeQuestionOutput - The return type for the answerGeneralKnowledgeQuestion function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const AnswerGeneralKnowledgeQuestionInputSchema = z.object({
  question: z.string().describe('The general knowledge question to answer.'),
});
export type AnswerGeneralKnowledgeQuestionInput = z.infer<
  typeof AnswerGeneralKnowledgeQuestionInputSchema
>;

const AnswerGeneralKnowledgeQuestionOutputSchema = z.object({
  answer: z.string().describe('The answer to the general knowledge question.'),
});
export type AnswerGeneralKnowledgeQuestionOutput = z.infer<
  typeof AnswerGeneralKnowledgeQuestionOutputSchema
>;

export async function answerGeneralKnowledgeQuestion(
  input: AnswerGeneralKnowledgeQuestionInput
): Promise<AnswerGeneralKnowledgeQuestionOutput> {
  return answerGeneralKnowledgeQuestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'answerGeneralKnowledgeQuestionPrompt',
  input: {schema: AnswerGeneralKnowledgeQuestionInputSchema},
  output: {schema: AnswerGeneralKnowledgeQuestionOutputSchema},
  prompt: `You are a helpful and informative general knowledge assistant.  Answer the following question to the best of your ability.\n\nQuestion: {{{question}}}`,
});

const answerGeneralKnowledgeQuestionFlow = ai.defineFlow(
  {
    name: 'answerGeneralKnowledgeQuestionFlow',
    inputSchema: AnswerGeneralKnowledgeQuestionInputSchema,
    outputSchema: AnswerGeneralKnowledgeQuestionOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
