
'use server';

import { commandBot } from '@/ai/flows/command-flow';
import type { CommandBotOutput } from '@/ai/flows/command-flow.types';
import { generateSpeech as generateSpeechFlow, GenerateSpeechInput } from "@/ai/flows/tts-flow";

export type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export type AIResponse = {
  response: CommandBotOutput;
  audioUrl?: string;
}

export async function getAIResponse(messages: Message[]): Promise<AIResponse> {
  if (!messages || messages.length === 0) {
    return { response: { action: 'text', reply: "Hello! How can I help you today?" } };
  }

  const lastMessage = messages[messages.length - 1];
  
  if (lastMessage.role !== 'user') {
    // Should not happen, but as a safeguard.
    return { response: { action: 'text', reply: "I am processing a request. Please wait." } };
  }

  const userInput = lastMessage.content;

  try {
    const commandResult = await commandBot({ query: userInput });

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
      audioUrl: audioUrl,
    };
  } catch (error) {
    console.error("AI flow error:", error);
    return { 
        response: { 
            action: 'text', 
            reply: "I'm sorry, but I seem to be having trouble connecting. Please try again in a moment." 
        }
    };
  }
}
