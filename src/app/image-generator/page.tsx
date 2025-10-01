'use client';

import { useState, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { generateImage } from './actions';
import {
  ChevronLeft,
  Loader2,
  Download,
  Share2,
  Trash2,
  Wand2,
  X,
  Sparkles,
  Palette,
  Crop,
  Minus,
  Plus
} from 'lucide-react';

type GeneratedImage = {
  id: string;
  url: string;
  prompt: string;
  date: string;
};

export default function VisualCanvasPage() {
  const [prompt, setPrompt] = useState('');
  const [negativePrompt, setNegativePrompt] = useState('');
  const [style, setStyle] = useState('Photorealistic');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [numberOfImages, setNumberOfImages] = useState(1);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [activeImage, setActiveImage] = useState<GeneratedImage | null>(null);

  const { toast } = useToast();
  
  const PROMPT_CHARACTER_LIMIT = 500;
  const MIN_PROMPT_LENGTH = 10;

  const handleGenerate = async () => {
    if (prompt.length < MIN_PROMPT_LENGTH) return;
    setIsGenerating(true);
    setActiveImage(null);

    try {
      const result = await generateImage({
        prompt,
        negativePrompt,
        style,
        aspectRatio,
        numberOfImages,
      });

      if (result.error) {
        throw new Error(result.error);
      }

      const newImages: GeneratedImage[] = result.images.map((img, index) => ({
        id: `img_${Date.now()}_${index}`,
        url: img.url,
        prompt: img.prompt,
        date: new Date().toLocaleString(),
      }));
      
      setGeneratedImages(prev => [...newImages, ...prev].slice(0, 10));
      setActiveImage(newImages[0]);

    } catch (error) {
      console.error('Generation failed:', error);
      toast({
        variant: 'destructive',
        title: 'Image generation failed',
        description: `Please refine your prompt or try again.`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDeleteImage = (id: string) => {
    setGeneratedImages(prev => {
        const newImages = prev.filter(img => img.id !== id);
        if (activeImage?.id === id) {
            setActiveImage(newImages.length > 0 ? newImages[0] : null);
        }
        return newImages;
    });
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <Link href="/" className="flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Home
          </Link>
          <h1 className="text-4xl font-bold font-headline text-primary flex items-center gap-2">
            <Wand2 /> Visual Canvas
          </h1>
          <p className="text-muted-foreground mt-2">
            Transform your ideas into stunning visuals with the power of AI.
          </p>
        </header>

        <main className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Prompt-to-Image Generator</CardTitle>
              <CardDescription>Describe the image you want to create in detail.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="relative">
                <Textarea
                  placeholder="Describe your image here... e.g., 'A majestic lion with a crown of stars in a cosmic jungle'"
                  className="h-36"
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  maxLength={PROMPT_CHARACTER_LIMIT}
                />
                <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
                  {prompt.length} / {PROMPT_CHARACTER_LIMIT}
                </div>
                 {prompt && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-7 w-7"
                    onClick={() => setPrompt('')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </CardContent>
            <CardFooter>
               <Button
                size="lg"
                onClick={handleGenerate}
                disabled={isGenerating || prompt.length < MIN_PROMPT_LENGTH}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Image...
                  </>
                ) : (
                 <>
                  <Sparkles className="mr-2 h-4 w-4" />
                  Generate Image
                 </>
                )}
              </Button>
            </CardFooter>
          </Card>

          <Accordion type="single" collapsible>
            <AccordionItem value="customization-panel">
              <AccordionTrigger>Image Customization & Control Panel</AccordionTrigger>
              <AccordionContent className="space-y-6 pt-4">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="grid gap-2">
                    <Label htmlFor="style" className="flex items-center gap-2"><Palette/>Image Style</Label>
                    <Select value={style} onValueChange={setStyle}>
                      <SelectTrigger id="style">
                        <SelectValue placeholder="Select a style" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Photorealistic">Photorealistic</SelectItem>
                        <SelectItem value="Digital Art">Digital Art</SelectItem>
                        <SelectItem value="Fantasy">Fantasy</SelectItem>
                        <SelectItem value="Abstract">Abstract</SelectItem>
                        <SelectItem value="Anime">Anime</SelectItem>
                        <SelectItem value="Watercolor">Watercolor</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label htmlFor="aspect-ratio" className="flex items-center gap-2"><Crop/>Aspect Ratio</Label>
                     <Select value={aspectRatio} onValueChange={setAspectRatio}>
                      <SelectTrigger id="aspect-ratio">
                        <SelectValue placeholder="Select aspect ratio" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1:1">1:1 (Square)</SelectItem>
                        <SelectItem value="16:9">16:9 (Landscape)</SelectItem>
                        <SelectItem value="9:16">9:16 (Portrait)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="negative-prompt">Things to Exclude</Label>
                    <Input id="negative-prompt" placeholder="e.g., 'blurry, text, ugly, watermark'" value={negativePrompt} onChange={e => setNegativePrompt(e.target.value)} />
                </div>
                <div className="grid gap-2">
                    <Label>Number of Images: {numberOfImages}</Label>
                    <div className="flex items-center gap-4">
                       <Button size="icon" variant="outline" onClick={() => setNumberOfImages(n => Math.max(1, n-1))}><Minus/></Button>
                       <Slider min={1} max={4} step={1} value={[numberOfImages]} onValueChange={([val]) => setNumberOfImages(val)} />
                       <Button size="icon" variant="outline" onClick={() => setNumberOfImages(n => Math.min(4, n+1))}><Plus/></Button>
                    </div>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          
          <Card>
            <CardHeader>
                <CardTitle>Output & Image Management</CardTitle>
                <CardDescription>Review, download, or share your creations.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="w-full aspect-square bg-secondary rounded-lg flex items-center justify-center relative overflow-hidden">
                  {isGenerating && (
                     <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Loader2 className="h-12 w-12 animate-spin text-primary" />
                        <p>Generating your masterpiece...</p>
                      </div>
                  )}
                  {!isGenerating && activeImage && (
                    <Image src={activeImage.url} alt={activeImage.prompt} fill style={{objectFit: 'contain'}} />
                  )}
                   {!isGenerating && !activeImage && (
                     <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Wand2 className="h-12 w-12 opacity-50" />
                        <p>Your generated image will appear here.</p>
                      </div>
                  )}
                </div>
                {activeImage && (
                  <div className="flex flex-wrap gap-2 justify-center">
                      <Button asChild>
                        <a href={activeImage.url} download={`${activeImage.prompt.slice(0,20)}.png`}><Download className="mr-2"/>Download</a>
                      </Button>
                      <Button variant="outline"><Share2 className="mr-2"/>Share</Button>
                      <Button variant="outline">Enhance Resolution</Button>
                      <Button variant="outline" onClick={() => handleDeleteImage(activeImage.id)}><Trash2 className="mr-2"/>Delete</Button>
                  </div>
                )}
            </CardContent>
            {generatedImages.length > 0 && (
              <CardFooter className="flex-col items-start gap-4">
                  <h3 className="font-semibold text-lg">Image History</h3>
                  <div className="w-full overflow-x-auto pb-4">
                    <div className="flex gap-4">
                      {generatedImages.map((img) => (
                          <div key={img.id} className="relative shrink-0 w-24 h-24 rounded-md overflow-hidden cursor-pointer border-2 border-transparent hover:border-primary" onClick={() => setActiveImage(img)}>
                            <Image src={img.url} alt={img.prompt} fill style={{objectFit: 'cover'}}/>
                            {activeImage?.id === img.id && <div className="absolute inset-0 bg-black/50 border-2 border-primary"/>}
                          </div>
                      ))}
                    </div>
                  </div>
              </CardFooter>
            )}
          </Card>
        </main>
      </div>
    </div>
  );
}
