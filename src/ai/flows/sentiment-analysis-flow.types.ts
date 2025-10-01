// src/ai/flows/sentiment-analysis-flow.types.ts
import { z } from 'zod';

export const SentimentAnalysisInputSchema = z.object({
  text: z.string().describe('The text to analyze.'),
});
export type SentimentAnalysisInput = z.infer<typeof SentimentAnalysisInputSchema>;

const SentimentEnum = z.enum([
    "Positive",
    "Negative",
    "Neutral",
    "Mixed",
    "Calm",
    "Anxious/Urgent",
    "Confused",
    "Informative",
    "Questioning",
    "Assertive",
    "Error",
]);

export const SentimentAnalysisOutputSchema = z.object({
  sentiment: SentimentEnum.describe("The dominant sentiment of the text."),
  confidence: z.number().min(0).max(1).describe('The confidence score of the sentiment analysis.'),
});
export type SentimentAnalysisOutput = z.infer<typeof SentimentAnalysisOutputSchema>;
