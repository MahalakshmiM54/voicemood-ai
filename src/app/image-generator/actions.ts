'use server';

import { generateImage as generateImageFlow, GenerateImageInput } from "@/ai/flows/image-generation-flow";

export async function generateImage(input: GenerateImageInput): Promise<{ images: { url: string; prompt: string }[]; error?: string }> {
  try {
    const result = await generateImageFlow(input);
    return { images: result.images };
  } catch (e: any) {
    console.error("Image Generation Flow Error:", e);
    return { 
      images: [],
      error: e.message || "An unknown error occurred during image generation." 
    };
  }
}
