// src/app/verbal-twin-studio/actions.ts
'use server';

import { generateSpeech as generateSpeechFlow, GenerateSpeechInput } from "@/ai/flows/tts-flow";

export async function generateSpeech(input: GenerateSpeechInput): Promise<{ audioUrl?: string, error?: string }> {
  try {
    const result = await generateSpeechFlow(input);
    return { audioUrl: result.media };
  } catch (e: any) {
    console.error("TTS Flow Error:", e);
    // In a real app, you might want to inspect the error to give a more specific message.
    return { error: e.message || "An unknown error occurred during audio generation." };
  }
}
