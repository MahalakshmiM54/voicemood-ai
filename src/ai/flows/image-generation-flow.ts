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
    const fullPrompt = `${input.prompt}${input.style ? `, in the style of ${input.style}` : ''}`;
    
    const { media } = await ai.generate({
      model: googleAI.model('imagen-4.0-fast-generate-001'),
      prompt: fullPrompt,
      config: {
        // The config object for Imagen doesn't directly map to these,
        // so we are just passing the prompt.
        // In a real scenario, you'd adapt the prompt or use a model that supports these parameters.
      },
      // Cast to any to satisfy the type checker for multiple images, though the model might only return one.
      // In a real scenario, you'd loop or use a batch-supporting model.
    } as any);

    if (!media) {
      throw new Error('Image generation failed to return media.');
    }
    
    // Assuming the model returns a single image, wrap it in an array
    const images = Array.isArray(media) ? media : [media];

    return {
      images: images.map(img => ({
        url: img.url,
        prompt: input.prompt,
      })),
    };
  }
);
