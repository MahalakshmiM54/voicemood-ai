// src/ai/flows/tts-flow.ts
'use server';
/**
 * @fileOverview A flow for generating speech from text using a cloned voice.
 *
 * - generateSpeech - A function that handles the text-to-speech generation process.
 * - GenerateSpeechInput - The input type for the generateSpeechFlow function.
 * - GenerateSpeechOutput - The return type for the generateSpeechFlow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { googleAI } from '@genkit-ai/googleai';
import wav from 'wav';

export const GenerateSpeechInputSchema = z.object({
  text: z.string().max(4000).describe('The text to be converted to speech.'),
  voice: z.string().describe('The ID of the cloned voice to use.'),
  stability: z.number().min(0).max(1).describe('Controls the emotional range. Lower is more expressive.'),
  clarity: z.number().min(0).max(1).describe('Controls the similarity to the original voice.'),
  style_prompt: z.string().optional().describe('A natural language prompt for delivery style.'),
  language_code: z.string().describe('The language of the text.'),
});
export type GenerateSpeechInput = z.infer<typeof GenerateSpeechInputSchema>;

export const GenerateSpeechOutputSchema = z.object({
  media: z.string().describe("A data URI of the generated audio in WAV format. Format: 'data:audio/wav;base64,<encoded_data>'"),
});
export type GenerateSpeechOutput = z.infer<typeof GenerateSpeechOutputSchema>;

async function toWav(pcmData: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const writer = new wav.Writer({
      channels: 1,
      sampleRate: 24000,
      bitDepth: 16,
    });
    
    const buffers: Buffer[] = [];
    writer.on('data', chunk => buffers.push(chunk));
    writer.on('end', () => resolve(Buffer.concat(buffers).toString('base64')));
    writer.on('error', reject);
    
    writer.write(pcmData);
    writer.end();
  });
}

// This is a placeholder for the actual API call.
// In a real implementation, you would use a Genkit tool or flow that calls a TTS service.
// We are mocking the response for now.
const fakeTtsService = async (input: GenerateSpeechInput) => {
    // Mock generating PCM audio data and then converting to WAV.
    // This creates a simple silent WAV file as a placeholder.
    const duration = Math.max(1, input.text.length / 10); // seconds
    const sampleRate = 24000;
    const numSamples = Math.floor(duration * sampleRate);
    const buffer = Buffer.alloc(numSamples * 2); // 16-bit audio
    
    const wavBase64 = await toWav(buffer);
    return `data:audio/wav;base64,${wavBase64}`;
}

const generateSpeechFlow = ai.defineFlow(
  {
    name: 'generateSpeechFlow',
    inputSchema: GenerateSpeechInputSchema,
    outputSchema: GenerateSpeechOutputSchema,
  },
  async (input) => {
    console.log("TTS Generation Input:", {
      text: input.text.substring(0, 50) + '...', // Log snippet
      voice: input.voice,
      stability: input.stability,
      clarity: input.clarity,
      style_prompt: input.style_prompt,
    });

    // In a real implementation, you'd use a model like this:
    /*
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'), // or a specific TTS model
      prompt: input.text,
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            // This is where you'd map your `input.voice` ID to a real voice model or custom voice
            prebuiltVoiceConfig: { voiceName: 'Algenib' },
          },
           // stability, clarity, style_prompt would be mapped here if supported
        },
      },
    });

    if (!media) {
      throw new Error('No media was returned from the TTS model.');
    }
    
    const audioBuffer = Buffer.from(media.url.substring(media.url.indexOf(',') + 1), 'base64');
    const wavBase64 = await toWav(audioBuffer);
    
    return {
      media: `data:audio/wav;base64,${wavBase64}`,
    };
    */
    
    // Using the fake service for demonstration
    const audioDataUri = await fakeTtsService(input);

    return {
      media: audioDataUri
    };
  }
);

export async function generateSpeech(input: GenerateSpeechInput): Promise<GenerateSpeechOutput> {
    return generateSpeechFlow(input);
}
