// src/ai/flows/maintain-contextual-understanding.ts
'use server';

/**
 * @fileOverview An AI agent that maintains contextual understanding during a conversation.
 *
 * - contextualUnderstanding - A function that processes user input and maintains conversation context.
 * - ContextualUnderstandingInput - The input type for the contextualUnderstanding function.
 * - ContextualUnderstandingOutput - The return type for the contextualUnderstanding function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { getWeatherTool } from '@/services/weather';

const ContextualUnderstandingInputSchema = z.object({
  userInput: z.string().describe('The user input to process.'),
  conversationHistory: z.string().describe('The previous conversation history.'),
});
export type ContextualUnderstandingInput = z.infer<typeof ContextualUnderstandingInputSchema>;

const ContextualUnderstandingOutputSchema = z.object({
  response: z.string().describe('The response to the user input, considering the conversation history.'),
  updatedConversationHistory: z.string().describe('The updated conversation history including the latest user input and response.'),
});
export type ContextualUnderstandingOutput = z.infer<typeof ContextualUnderstandingOutputSchema>;

export async function contextualUnderstanding(
  input: ContextualUnderstandingInput
): Promise<ContextualUnderstandingOutput> {
  return contextualUnderstandingFlow(input);
}

const prompt = ai.definePrompt({
  name: 'contextualUnderstandingPrompt',
  input: {schema: ContextualUnderstandingInputSchema},
  output: {schema: ContextualUnderstandingOutputSchema},
  tools: [getWeatherTool],
  prompt: `You are a helpful AI assistant that maintains context throughout a conversation. When a user asks a question, you should provide an answer based on real-time information. If the user asks for weather information, use the provided tool to get the current weather conditions.

  Previous Conversation:
  {{conversationHistory}}

  User Input:
  {{userInput}}

  Based on the previous conversation and the current user input, generate a response that is relevant and helpful.

  Also, update the conversation history with the latest user input and your response. Return both the response and the updated conversation history.

  Response:
  `,config: {
    safetySettings: [
      {
        category: 'HARM_CATEGORY_HATE_SPEECH',
        threshold: 'BLOCK_ONLY_HIGH',
      },
      {
        category: 'HARM_CATEGORY_DANGEROUS_CONTENT',
        threshold: 'BLOCK_NONE',
      },
      {
        category: 'HARM_CATEGORY_HARASSMENT',
        threshold: 'BLOCK_MEDIUM_AND_ABOVE',
      },
      {
        category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT',
        threshold: 'BLOCK_LOW_AND_ABOVE',
      },
    ],
  },
});

const contextualUnderstandingFlow = ai.defineFlow(
  {
    name: 'contextualUnderstandingFlow',
    inputSchema: ContextualUnderstandingInputSchema,
    outputSchema: ContextualUnderstandingOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);

    return {
      response: output!.response,
      updatedConversationHistory: input.conversationHistory + '\nUser: ' + input.userInput + '\nAssistant: ' + output!.response,
    };
  }
);
