
'use server';

import { contextualUnderstanding } from '@/ai/flows/maintain-contextual-understanding';
import { analyzeSentiment, Sentiment } from '@/ai/flows/analyze-sentiment-flow';
import { generateSpeech as generateSpeechFlow, GenerateSpeechInput } from "@/ai/flows/tts-flow";

export type Message = {
  role: 'user' | 'assistant';
  content: string;
  sentiment?: Sentiment;
};

export type AIResponse = {
  response: string;
  sentiment: Sentiment;
  audioUrl?: string;
}

export async function getAIResponseWithSentiment(messages: Message[]): Promise<AIResponse> {
  if (!messages || messages.length === 0) {
    return { response: "Hello! How can I help you today?", sentiment: 'Neutral' };
  }

  const lastMessage = messages[messages.length - 1];
  
  if (lastMessage.role !== 'user') {
    return { response: "I am processing a request. Please wait for my response.", sentiment: 'Neutral' };
  }

  const userInput = lastMessage.content;
  
  const conversationHistory = messages
    .slice(0, -1)
    .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
    .join('\n');

  try {
    const [contextResult, sentimentResult] = await Promise.all([
      contextualUnderstanding({ userInput, conversationHistory }),
      analyzeSentiment({ message: userInput })
    ]);

    const speechResult = await generateSpeechFlow({
        text: contextResult.response,
        voice: "Algenib", // Using a standard prebuilt voice
        stability: 0.75,
        clarity: 0.98,
        language_code: "en-US",
    });
    
    return {
      response: contextResult.response,
      sentiment: sentimentResult.sentiment,
      audioUrl: speechResult.media,
    };
  } catch (error) {
    console.error("AI flow error:", error);
    return { 
        response: "I'm sorry, but I seem to be having trouble connecting. Please try again in a moment.",
        sentiment: 'Neutral'
    };
  }
}
