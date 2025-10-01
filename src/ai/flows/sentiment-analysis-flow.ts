
'use server';
/**
 * @fileOverview An AI flow for analyzing the sentiment of a given text.
 *
 * - sentimentAnalysis - A function that returns the sentiment of a text.
 */

import { ai } from '@/ai/genkit';
import {
  SentimentAnalysisInputSchema,
  SentimentAnalysisOutputSchema,
  type SentimentAnalysisInput,
  type SentimentAnalysisOutput
} from './sentiment-analysis-flow.types';


export async function sentimentAnalysis(input: SentimentAnalysisInput): Promise<SentimentAnalysisOutput> {
  return sentimentAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'sentimentAnalysisPrompt',
  input: { schema: SentimentAnalysisInputSchema },
  output: { schema: SentimentAnalysisOutputSchema },
  prompt: `Analyze the sentiment of the following text.

Your analysis should categorize the text into one of the following sentiments:
- "Positive": Expressing happiness, satisfaction, or agreement.
- "Negative": Expressing sadness, anger, dissatisfaction, or disagreement.
- "Neutral": The text is objective and does not express strong emotion.
- "Mixed": The text contains a mix of positive and negative sentiments.
- "Calm": The tone is relaxed, patient, and without urgency.
- "Anxious/Urgent": The tone suggests stress, urgency, or worry.
- "Confused": The user seems unsure, lost, or is asking for clarification.
- "Informative": The user is providing information or a statement of fact.
- "Questioning": The user is asking a direct question.
- "Assertive": The user is making a strong statement or command.

Provide a confidence score between 0.0 (not confident) and 1.0 (very confident).

Text to analyze:
"{{{text}}}"
`,
});

const sentimentAnalysisFlow = ai.defineFlow(
  {
    name: 'sentimentAnalysisFlow',
    inputSchema: SentimentAnalysisInputSchema,
    outputSchema: SentimentAnalysisOutputSchema,
  },
  async (input) => {
    try {
        const { output } = await prompt(input);
        if (!output) {
            return { sentiment: 'Error', confidence: 0.0 };
        }
        return output;
    } catch (error) {
        console.error("Error in sentiment analysis flow:", error);
        return { sentiment: 'Error', confidence: 0.0 };
    }
  }
);
