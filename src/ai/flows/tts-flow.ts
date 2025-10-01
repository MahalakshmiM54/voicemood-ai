
'use server';
/**
 * @fileOverview A flow for generating speech from text using a cloned voice.
 *
 * - generateSpeech - A function that handles the text-to-speech generation process.
 * - GenerateSpeechInput - The input type for the generateSpeechFlow function.
 * - GenerateSpeechOutput - The return type for the generateSpeechFlow function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'zod';
import { googleAI } from '@genkit-ai/google-genai';
import wav from 'wav';

const GenerateSpeechInputSchema = z.object({
  text: z.string().max(4000).describe('The text to be converted to speech.'),
  voice: z.string().describe('The ID of the prebuilt voice to use (e.g., Algenib).'),
  stability: z.number().min(0).max(1).describe('Controls the emotional range. Lower is more expressive.'),
  clarity: z.number().min(0).max(1).describe('Controls the similarity to the original voice.'),
  style_prompt: z.string().optional().describe('A natural language prompt for delivery style.'),
  language_code: z.string().describe('The language of the text.'),
});
export type GenerateSpeechInput = z.infer<typeof GenerateSpeechInputSchema>;

const GenerateSpeechOutputSchema = z.object({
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

const generateSpeechFlow = ai.defineFlow(
  {
    name: 'generateSpeechFlow',
    inputSchema: GenerateSpeechInputSchema,
    outputSchema: GenerateSpeechOutputSchema,
  },
  async (input) => {
    const { media } = await ai.generate({
      model: googleAI.model('gemini-2.5-flash-preview-tts'),
      prompt: input.text,
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: input.voice || 'Algenib' },
          },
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
  }
);

export async function generateSpeech(input: GenerateSpeechInput): Promise<GenerateSpeechOutput> {
    return generateSpeechFlow(input);
}
