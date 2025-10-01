'use server';
/**
 * @fileOverview An image generation AI agent.
 *
 * - generateImage - A function that handles the image generation process.
 * - GenerateImageInput - The input type for the generateImage function.
 * - GenerateImageOutput - The return type for the generateImage function.
 */

import {ai} from '@/ai/genkit';
import {googleAI} from '@genkit-ai/google-genai';
import {z} from 'genkit';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('The text prompt to generate an image from.'),
});
export type GenerateImageInput = z.infer<typeof GenerateImageInputSchema>;

const GenerateImageOutputSchema = z.object({
  images: z.array(z.object({
    url: z.string().describe("A data URI of the generated image. Format: 'data:image/png;base64,<encoded_data>'"),
    prompt: z.string().describe('The prompt used to generate this image.'),
  })).describe('The generated images.'),
});
export type GenerateImageOutput = z.infer<typeof GenerateImageOutputSchema>;

export async function generateImage(input: GenerateImageInput): Promise<GenerateImageOutput> {
  return generateImageFlow(input);
}

const generateImageFlow = ai.defineFlow(
  {
    name: 'generateImageFlow',
    inputSchema: GenerateImageInputSchema,
    outputSchema: GenerateImageOutputSchema,
  },
  async (input) => {
    try {
        const { media } = await ai.generate({
            model: googleAI.model('imagen-4.0-fast-generate-001'),
            prompt: input.prompt,
        });

        if (media) {
            return {
              images: [{
                  url: media.url,
                  prompt: input.prompt,
              }],
            };
        } else {
            throw new Error('Image generation call returned no media.');
        }
    } catch (error: any) {
        console.error('Error during image generation:', error);
        // Re-throwing the error to be caught by the action and displayed to the user.
        // It could have more details in a real scenario.
        throw new Error('Image generation failed. Please check the logs for details.');
    }
  }
);
