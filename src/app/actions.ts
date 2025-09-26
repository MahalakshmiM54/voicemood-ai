
'use server';

import { contextualUnderstanding } from '@/ai/flows/maintain-contextual-understanding';

export type Message = {
  role: 'user' | 'assistant';
  content: string;
};

export async function getAIResponse(messages: Message[]): Promise<string> {
  if (!messages || messages.length === 0) {
    // This case should ideally not be hit if the first message is handled client-side.
    return "Hello! How can I help you today?";
  }

  const lastMessage = messages[messages.length - 1];
  
  if (lastMessage.role !== 'user') {
    // This might happen if the user tries to interact while the AI is thinking or speaking.
    // Let's return a graceful message.
    return "I am processing a request. Please wait for my response.";
  }

  const userInput = lastMessage.content;
  
  // Format the conversation history for the AI flow.
  const conversationHistory = messages
    .slice(0, -1)
    .map(msg => `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}`)
    .join('\n');

  try {
    const result = await contextualUnderstanding({ userInput, conversationHistory });
    return result.response;
  } catch (error) {
    console.error("AI flow error:", error);
    // Provide a user-friendly error message.
    return "I'm sorry, but I seem to be having trouble connecting. Please try again in a moment.";
  }
}
