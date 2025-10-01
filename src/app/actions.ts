
'use server';

import { contextualUnderstanding } from '@/ai/flows/maintain-contextual-understanding';
import { analyzeSentiment, Sentiment } from '@/ai/flows/analyze-sentiment-flow';

export type Message = {
  role: 'user' | 'assistant';
  content: string;
  sentiment?: Sentiment;
};

export type AIResponse = {
  response: string;
  sentiment: Sentiment;
}

export async function getAIResponseWithSentiment(messages: Message[]): Promise<AIResponse> {
  if (!messages || messages.length === 0) {
    // This case should ideally not be hit if the first message is handled client-side.
    return { response: "Hello! How can I help you today?", sentiment: 'Neutral' };
  }

  const lastMessage = messages[messages.length - 1];
  
  if (lastMessage.role !== 'user') {
    // This might happen if the user tries to interact while the AI is thinking or speaking.
    // Let's return a graceful message.
    return { response: "I am processing a request. Please wait for my response.", sentiment: 'Neutral' };
  }

  const userInput = lastMessage.content;
  
  // Format the conversation history for the AI flow.
  const conversationHistory = messages
    .slice(0, -1)
    .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
    .join('\n');

  try {
    const [contextResult, sentimentResult] = await Promise.all([
      contextualUnderstanding({ userInput, conversationHistory }),
      analyzeSentiment({ message: userInput })
    ]);
    
    return {
      response: contextResult.response,
      sentiment: sentimentResult.sentiment
    };
  } catch (error) {
    console.error("AI flow error:", error);
    // Provide a user-friendly error message.
    return { 
        response: "I'm sorry, but I seem to be having trouble connecting. Please try again in a moment.",
        sentiment: 'Neutral'
    };
  }
}
