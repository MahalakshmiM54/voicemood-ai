'use server';
/**
 * @fileOverview An image generation AI agent.
 *
 * - generateImage - A function that handles the image generation process.
 * - GenerateImageInput - The input type for the generateImage function.
 * - GenerateImageOutput - The return type for the generateImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import {googleAI} from '@genkit-ai/google-genai';

const GenerateImageInputSchema = z.object({
  prompt: z.string().describe('The text prompt to generate an image from.'),
  style: z.string().optional().describe('The style of the generated image.'),
  aspectRatio: z.string().optional().describe('The aspect ratio of the generated image.'),
  negativePrompt: z.string().optional().describe('Things to exclude from the image.'),
  numberOfImages: z.number().min(1).max(4).optional().describe('The number of images to generate.'),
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
    let fullPrompt = input.prompt;
    if (input.style) {
      fullPrompt += `, in the style of ${input.style}`;
    }
    if (input.negativePrompt) {
        fullPrompt += ` --no ${input.negativePrompt}`;
    }

    const numImages = input.numberOfImages || 1;

    const generationPromises = Array.from({ length: numImages }).map(() => 
      ai.generate({
        model: googleAI.model('imagen-4.0-fast-generate-001'),
        prompt: fullPrompt,
        config: {
          // The config for Imagen doesn't directly support aspectRatio.
          // It's often influenced by the prompt or requires a different model/API version.
        },
      })
    );
    
    const results = await Promise.all(generationPromises);

    const generatedImages = results.map(result => {
      if (!result.media) {
        console.warn('An image generation call failed to return media.');
        return null; 
      }
      return {
        url: result.media.url,
        prompt: input.prompt,
      };
    }).filter((img): img is { url: string; prompt: string } => img !== null);
    
    if (generatedImages.length === 0) {
      throw new Error('Image generation failed for all requested images.');
    }

    return {
      images: generatedImages,
    };
  }
);
