
'use server';

import { generateImage as generateImageFlow, GenerateImageInput } from "@/ai/flows/image-generation-flow";

export async function generateImage(input: GenerateImageInput): Promise<{ imageUrl: string; prompt: string; error?: string }> {
  try {
    const result = await generateImageFlow(input);
    return { imageUrl: result.imageUrl, prompt: result.prompt };
  } catch (e: any) {
    console.error("Image Generation Flow Error:", e);
    return { 
      imageUrl: '',
      prompt: '',
      error: e.message || "An unknown error occurred during image generation." 
    };
  }
}
