
'use server';

import { commandBot } from '@/ai/flows/command-flow';
import type { CommandBotOutput } from '@/ai/flows/command-flow.types';
import { generateSpeech as generateSpeechFlow, GenerateSpeechInput } from "@/ai/flows/tts-flow";
import { sentimentAnalysis } from '@/ai/flows/sentiment-analysis-flow';
import type { SentimentAnalysisOutput } from '@/ai/flows/sentiment-analysis-flow.types';

export type Message = {
  role: 'user' | 'assistant';
  content: string;
  sentiment?: SentimentAnalysisOutput;
};

export type AIResponse = {
  response: CommandBotOutput;
  sentiment: SentimentAnalysisOutput;
  audioUrl?: string;
}

export async function getAIResponse(messages: Message[]): Promise<AIResponse> {
  if (!messages || messages.length === 0) {
    const defaultSentiment = { sentiment: 'Neutral', confidence: 1.0 };
    return { 
      response: { action: 'text', reply: "Hello! How can I help you today?" },
      sentiment: defaultSentiment
    };
  }

  const lastMessage = messages[messages.length - 1];
  
  if (lastMessage.role !== 'user') {
    // Should not happen, but as a safeguard.
    const defaultSentiment = { sentiment: 'Neutral', confidence: 1.0 };
    return { 
        response: { action: 'text', reply: "I am processing a request. Please wait." },
        sentiment: defaultSentiment
    };
  }

  const userInput = lastMessage.content;

  try {
    // Run both flows in parallel
    const [commandResult, sentimentResult] = await Promise.all([
        commandBot({ query: userInput }),
        sentimentAnalysis({ text: userInput })
    ]);

    let audioUrl: string | undefined = undefined;
    if (commandResult.action === 'text' && commandResult.reply) {
        const speechResult = await generateSpeechFlow({
            text: commandResult.reply,
            voice: "Algenib",
            stability: 0.75,
            clarity: 0.98,
            language_code: "en-US",
        });
        audioUrl = speechResult.media;
    }
    
    return {
      response: commandResult,
      sentiment: sentimentResult,
      audioUrl: audioUrl,
    };
  } catch (error) {
    console.error("AI flow error:", error);
    const defaultSentiment = { sentiment: 'Error', confidence: 1.0 };
    return { 
        response: { 
            action: 'text', 
            reply: "I'm sorry, but I seem to be having trouble connecting. Please try again in a moment." 
        },
        sentiment: defaultSentiment,
    };
  }
}
