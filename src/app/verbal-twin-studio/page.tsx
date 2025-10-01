// src/app/verbal-twin-studio/page.tsx
'use client';

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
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
import { generateSpeech } from '@/app/verbal-twin-studio/actions';
import {
  ClipboardPaste,
  FileUp,
  X,
  ChevronLeft,
  Loader2,
  Play,
  Pause,
  Download,
  Trash2,
} from 'lucide-react';

type GeneratedAudio = {
  id: string;
  name: string;
  url: string;
  date: string;
};

export default function VerbalTwinStudio() {
  const [text, setText] = useState('');
  const [voice, setVoice] = useState('CLONE_XYZ123ABC_CUSTOM');
  const [stability, setStability] = useState([0.75]);
  const [clarity, setClarity] = useState([0.98]);
  const [stylePrompt, setStylePrompt] = useState('');
  const [language, setLanguage] = useState('en-US');
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationTime, setGenerationTime] = useState(0);
  const [generatedAudios, setGeneratedAudios] = useState<GeneratedAudio[]>([]);
  const [activeAudio, setActiveAudio] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  
  const CHARACTER_LIMIT = 4000;
  const MIN_CHARS_TO_GENERATE = 5;

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isGenerating) {
      setGenerationTime(0);
      interval = setInterval(() => {
        setGenerationTime(prev => prev + 1);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateSpeech({
        text,
        voice,
        stability: stability[0],
        clarity: clarity[0],
        style_prompt: stylePrompt,
        language_code: language,
      });

      if (result.error) {
        throw new Error(result.error);
      }
      
      const firstThreeWords = text.trim().split(/\s+/).slice(0, 3).join('');
      const date = new Date().toISOString().split('T')[0].replace(/-/g, '');
      const newAudio: GeneratedAudio = {
        id: `audio_${Date.now()}`,
        name: `${voice}_${date}_${firstThreeWords}`,
        url: result.audioUrl!,
        date: new Date().toLocaleString(),
      };

      setGeneratedAudios(prev => [newAudio, ...prev.slice(0, 9)]);
      setActiveAudio(newAudio.id);
      
      if(audioRef.current) {
        audioRef.current.src = newAudio.url;
        audioRef.current.play().catch(e => console.error("Autoplay failed", e));
        setIsPlaying(true);
      }

    } catch (error) {
      console.error('Generation failed:', error);
      toast({
        variant: 'destructive',
        title: 'Audio generation failed',
        description: `Error Code: 503. Please try again in a moment or check your account's API usage limit.`,
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleImportScript = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const fileContent = e.target?.result as string;
        setText(fileContent.slice(0, CHARACTER_LIMIT));
      };
      reader.readAsText(file);
    }
  };

  const handlePaste = async () => {
    try {
      const clipboardText = await navigator.clipboard.readText();
      setText(prev => (prev + clipboardText).slice(0, CHARACTER_LIMIT));
    } catch (err) {
      toast({ variant: 'destructive', title: 'Paste Failed', description: 'Could not read from clipboard.' });
    }
  };
  
  const handlePlayPause = (id: string, url: string) => {
    if (activeAudio === id && isPlaying) {
      audioRef.current?.pause();
      setIsPlaying(false);
    } else {
      if(audioRef.current) {
        audioRef.current.src = url;
        audioRef.current.play().catch(e => console.error("Playback failed", e));
        setActiveAudio(id);
        setIsPlaying(true);
      }
    }
  };
  
  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      const onPlay = () => setIsPlaying(true);
      const onPause = () => setIsPlaying(false);
      const onEnded = () => setIsPlaying(false);
      audio.addEventListener('play', onPlay);
      audio.addEventListener('pause', onPause);
      audio.addEventListener('ended', onEnded);
      return () => {
        audio.removeEventListener('play', onPlay);
        audio.removeEventListener('pause', onPause);
        audio.removeEventListener('ended', onEnded);
      };
    }
  }, [audioRef]);


  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <audio ref={audioRef} />
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
          <Link href="/voice-cloning" className="flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back to Voice Cloning
          </Link>
          <h1 className="text-4xl font-bold font-headline text-primary">Verbal Twin Studio</h1>
          <p className="text-muted-foreground mt-2">
            Bring your scripts to life. Generate high-quality audio with your cloned voice.
          </p>
        </header>

        <main className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>TTS Generator</CardTitle>
              <CardDescription>Enter your text, select your voice, and generate audio.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="relative">
                <Textarea
                  placeholder="Start typing or paste your script here..."
                  className="h-48 pr-12"
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  maxLength={CHARACTER_LIMIT}
                />
                <div className="absolute bottom-3 right-3 text-xs text-muted-foreground">
                  {text.length} / {CHARACTER_LIMIT}
                </div>
                 {text && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-7 w-7"
                    onClick={() => setText('')}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" onClick={handlePaste}><ClipboardPaste className="mr-2 h-4 w-4" />Paste from Clipboard</Button>
                <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
                  <FileUp className="mr-2 h-4 w-4" />Import Script
                </Button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImportScript}
                  className="hidden"
                  accept=".txt,.md"
                />
              </div>
              <div>
                <Label htmlFor="voice-selection" className="mb-2 block">Voice Selection</Label>
                <div className="flex items-center gap-4">
                  <Select value={voice} onValueChange={setVoice}>
                    <SelectTrigger id="voice-selection" className="w-[280px]">
                      <SelectValue placeholder="Select a voice" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="CLONE_XYZ123ABC_CUSTOM">CLONE_XYZ123ABC_CUSTOM</SelectItem>
                    </SelectContent>
                  </Select>
                  <Link href="/voice-cloning" className="text-sm text-primary hover:underline">Manage Voices</Link>
                </div>
              </div>
            </CardContent>
            <CardFooter>
               <Button
                size="lg"
                onClick={handleGenerate}
                disabled={isGenerating || text.length < MIN_CHARS_TO_GENERATE || !voice}
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Synthesizing... ({generationTime}s)
                  </>
                ) : (
                  'Generate Audio'
                )}
              </Button>
            </CardFooter>
          </Card>

          <Accordion type="single" collapsible>
            <AccordionItem value="advanced-controls">
              <AccordionTrigger>Advanced Control Panel</AccordionTrigger>
              <AccordionContent className="space-y-6 pt-4">
                <div className="grid gap-2">
                  <div className="flex justify-between">
                    <Label htmlFor="stability">Emotional Range</Label>
                    <span className="text-sm text-muted-foreground">{stability[0].toFixed(2)}</span>
                  </div>
                  <Slider id="stability" min={0} max={1} step={0.01} value={stability} onValueChange={setStability} />
                  <p className="text-xs text-muted-foreground">Low: Highly expressive/random. High: Consistent/Monotone.</p>
                </div>
                <div className="grid gap-2">
                  <div className="flex justify-between">
                    <Label htmlFor="clarity">Clone Fidelity</Label>
                    <span className="text-sm text-muted-foreground">{clarity[0].toFixed(2)}</span>
                  </div>
                  <Slider id="clarity" min={0.85} max={1} step={0.01} value={clarity} onValueChange={setClarity} />
                   <p className="text-xs text-muted-foreground">Similarity to the original voice. Locked above 0.85 for quality.</p>
                </div>
                 <div className="grid gap-2">
                    <Label htmlFor="style-prompt">Delivery Style</Label>
                    <Input id="style-prompt" placeholder="e.g., Speak slowly, with a dramatic tone." value={stylePrompt} onChange={e => setStylePrompt(e.target.value)} />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="language">Target Language</Label>
                  <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger id="language" className="w-[280px]">
                        <SelectValue placeholder="Select language" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en-US">English (US)</SelectItem>
                        <SelectItem value="es-ES">Spanish</SelectItem>
                        <SelectItem value="fr-FR">French</SelectItem>
                        <SelectItem value="de-DE">German</SelectItem>
                        <SelectItem value="ja-JP">Japanese</SelectItem>
                      </SelectContent>
                    </Select>
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
          
          <Card>
            <CardHeader>
                <CardTitle>Output & File Management</CardTitle>
                <CardDescription>Review, play, and download your generated audio clips.</CardDescription>
            </CardHeader>
            <CardContent>
                {generatedAudios.length > 0 ? (
                    <div className="space-y-4">
                        <h3 className="font-semibold text-lg">Recent Clips</h3>
                        <ul className="space-y-3">
                            {generatedAudios.map((audio) => (
                                <li key={audio.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                                    <div className="flex items-center gap-4">
                                        <Button size="icon" variant="outline" onClick={() => handlePlayPause(audio.id, audio.url)}>
                                            {activeAudio === audio.id && isPlaying ? <Pause className="h-5 w-5"/> : <Play className="h-5 w-5"/>}
                                        </Button>
                                        <div>
                                            <p className="font-medium">{audio.name}.mp3</p>
                                            <p className="text-sm text-muted-foreground">{audio.date}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Button variant="ghost" size="icon" asChild>
                                          <a href={audio.url} download={`${audio.name}.mp3`}>
                                            <Download className="h-5 w-5"/>
                                          </a>
                                        </Button>
                                        <Button variant="ghost" size="icon" onClick={() => setGeneratedAudios(audios => audios.filter(a => a.id !== audio.id))}>
                                            <Trash2 className="h-5 w-5 text-destructive"/>
                                        </Button>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <div className="text-center py-8 text-muted-foreground">
                        <p>Your generated audio clips will appear here.</p>
                    </div>
                )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
