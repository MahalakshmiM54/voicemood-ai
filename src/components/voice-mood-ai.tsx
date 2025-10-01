
'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Bot, Loader2, Mic, Send, User, X, Mic2, BarChart2, Link2, ExternalLink } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getAIResponse, type Message, type AIResponse } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis } from "recharts"

type Status = 'idle' | 'listening' | 'thinking';
type View = 'chat' | 'dashboard' | 'links';

let SpeechRecognition: any = null;
if (typeof window !== 'undefined') {
  SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
}

const externalLinks = [
    { name: 'YouTube', url: 'https://www.youtube.com', description: 'Video sharing platform.' },
    { name: 'Google', url: 'https://www.google.com', description: 'The world\'s search engine.' },
    { name: 'Netflix', url: 'https://www.netflix.com', description: 'Streaming service for movies & TV.' },
    { name: 'Spotify', url: 'https://www.spotify.com', description: 'Digital music service.' },
    { name: 'Instagram', url: 'https://www.instagram.com', description: 'Photo and video sharing.' },
    { name: 'Twitter (X)', url: 'https://www.twitter.com', description: 'Social media and news.' },
    { name: 'Amazon', url: 'https://www.amazon.com', description: 'E-commerce and cloud computing.' },
    { name: 'Facebook', url: 'https://www.facebook.com', description: 'Social networking service.' },
    { name: 'Reddit', url: 'https://www.reddit.com', description: 'Community and discussion forums.' },
    { name: 'Wikipedia', url: 'https://www.wikipedia.org', description: 'The free encyclopedia.' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com', description: 'Professional networking.' },
    { name: 'GitHub', url: 'https://www.github.com', description: 'Code hosting and collaboration.' },
];

export function VoiceMoodAI() {
  const [status, setStatus] = useState<Status>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [textInput, setTextInput] = useState('');
  const [view, setView] = useState<View>('chat');
  
  const recognitionRef = useRef<any | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const sentimentData = messages
    .map(m => m.sentiment?.sentiment)
    .filter((s): s is string => !!s && s !== 'Error')
    .reduce((acc, sentiment) => {
        acc[sentiment] = (acc[sentiment] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

  const chartData = Object.entries(sentimentData).map(([name, total]) => ({ name, total }));


  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  };

  useEffect(() => {
    if (view === 'chat') {
        scrollToBottom();
    }
  }, [messages, status, view]);

  useEffect(() => {
    if (status === 'idle') {
      inputRef.current?.focus();
    }
  }, [status]);
  
  const playAudio = (audioUrl: string) => {
    if (audioRef.current && audioUrl) {
        audioRef.current.src = audioUrl;
        audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
    }
  };

  const processMessage = async (content: string) => {
    if (!content.trim() || status !== 'idle') return;

    const userMessage: Message = { role: 'user', content };
    setMessages(prev => [...prev, userMessage]);
    setTextInput('');
    setStatus('thinking');

    try {
        const result: AIResponse = await getAIResponse([...messages, userMessage]);
        
        // Update user message with sentiment
        setMessages(prev => prev.map((msg, i) => i === prev.length - 1 ? { ...msg, sentiment: result.sentiment } : msg));

        if (result.response.action === 'open_url' && result.response.url) {
            window.open(result.response.url, '_blank');
            const assistantMessage: Message = { role: 'assistant', content: `Opening: ${result.response.url}` };
            setMessages(prev => [...prev, assistantMessage]);
        } else if (result.response.action === 'text' && result.response.reply) {
            const assistantMessage: Message = { role: 'assistant', content: result.response.reply };
            setMessages(prev => [...prev, assistantMessage]);
            if (result.audioUrl) {
                playAudio(result.audioUrl);
            }
        }

    } catch (err) {
      console.error("Error getting AI response", err);
      toast({ variant: 'destructive', title: 'AI Error', description: 'Failed to get a response.' });
      setMessages(prev => [...prev, { role: 'assistant', content: "I'm having some trouble connecting. Please try again."}])
    } finally {
        setStatus('idle');
    }
  };

  const handleTextSubmit = (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    processMessage(textInput);
  };
  
  const handleListen = async () => {
    if (status === 'listening') {
      recognitionRef.current?.stop();
      setStatus('idle');
      return;
    }

    if (!SpeechRecognition) {
      toast({
        variant: 'destructive',
        title: 'Browser Not Supported',
        description: 'Your browser does not support Speech Recognition.',
      });
      return;
    }
    
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = false;
    recognitionRef.current.interimResults = false;

    recognitionRef.current.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      processMessage(transcript);
    };

    recognitionRef.current.onend = () => {
      setStatus('idle');
    };

    recognitionRef.current.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      toast({
        variant: 'destructive',
        title: 'Recognition Error',
        description: event.error === 'not-allowed' ? 'Microphone access was denied.' : `An error occurred: ${event.error}`,
      });
      setStatus('idle');
    };

    try {
      // We need to request permission before starting recognition
      await navigator.mediaDevices.getUserMedia({ audio: true });
      recognitionRef.current.start();
      setStatus('listening');
    } catch (err) {
      console.error("Microphone permission error", err);
      toast({
        variant: 'destructive',
        title: 'Microphone Access Denied',
        description: 'Please allow microphone access to use the voice assistant.',
      });
      setStatus('idle');
    }
  };

  const stopInteraction = () => {
    if (recognitionRef.current && status === 'listening') {
      recognitionRef.current.abort();
    }
    if (audioRef.current) {
        audioRef.current.pause();
    }
    setStatus('idle');
  };

  const renderView = () => {
    switch (view) {
        case 'dashboard':
            return (
                <div className="h-[calc(60vh+85px)] p-6">
                    <h3 className="text-lg font-semibold mb-4 text-center">Conversation Sentiment</h3>
                    {chartData.length > 0 ? (
                    <ResponsiveContainer width="100%" height="90%">
                        <BarChart data={chartData}>
                            <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                            <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                            <Bar dataKey="total" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground">
                            <BarChart2 className="size-12 mb-4 opacity-50" />
                            <p>No sentiment data yet.</p>
                            <p className="text-sm">Start a conversation to see your analysis.</p>
                        </div>
                    )}
                </div>
            );
        case 'links':
            return (
                <div className="h-[calc(60vh+85px)] p-6">
                    <h3 className="text-lg font-semibold mb-4 text-center">Link Directory</h3>
                    <ScrollArea className="h-full">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {externalLinks.map((link) => (
                                <a href={link.url} target="_blank" rel="noopener noreferrer" key={link.name} className="block">
                                    <Card className="hover:bg-secondary hover:shadow-lg transition-all">
                                        <CardHeader>
                                            <CardTitle className="flex items-center justify-between">
                                                {link.name}
                                                <ExternalLink className="size-4 text-muted-foreground" />
                                            </CardTitle>
                                            <CardDescription>{link.description}</CardDescription>
                                        </CardHeader>
                                    </Card>
                                </a>
                            ))}
                        </div>
                    </ScrollArea>
                </div>
            );
        case 'chat':
        default:
            return (
                <>
                <ScrollArea className="h-[60vh]" ref={scrollAreaRef}>
                    <div className="p-6 space-y-6">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground pt-12">
                            <Bot className="size-12 mb-4 opacity-50" />
                            <p>I am VoiceMood AI, your personal command assistant. <br/> Press the microphone or type a command to begin.</p>
                        </div>
                    )}
                    {messages.map((msg, index) => (
                        <div key={index} className={cn("flex items-start gap-3", msg.role === 'user' ? 'justify-end' : '')}>
                        {msg.role === 'assistant' && (
                            <Avatar className="bg-accent size-9">
                            <AvatarFallback><Bot className="text-accent-foreground" /></AvatarFallback>
                            </Avatar>
                        )}
                        <div className={cn(
                            "max-w-[80%] rounded-xl p-3 px-4 text-sm shadow-md relative",
                            msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-secondary rounded-bl-none'
                        )}>
                            {msg.content}
                            {msg.role === 'user' && msg.sentiment && (
                                <div className="text-xs opacity-70 mt-2">{msg.sentiment.sentiment} ({Math.round(msg.sentiment.confidence * 100)}%)</div>
                            )}
                        </div>
                        {msg.role === 'user' && (
                            <Avatar className="size-9">
                            <AvatarFallback><User /></AvatarFallback>
                            </Avatar>
                        )}
                        </div>
                    ))}
                    {status === 'thinking' && (
                         <div className="flex items-start gap-3">
                            <Avatar className="bg-accent size-9">
                                <AvatarFallback><Loader2 className="text-accent-foreground animate-spin" /></AvatarFallback>
                            </Avatar>
                            <div className="max-w-[80%] rounded-xl p-3 px-4 text-sm shadow-md bg-secondary rounded-bl-none italic">
                                Thinking...
                            </div>
                        </div>
                    )}
                    </div>
                </ScrollArea>
                <footer className="p-4 border-t bg-background/50">
                    <div className="relative flex items-center justify-center w-full">
                        <form onSubmit={handleTextSubmit} className="flex gap-2 w-full">
                        <Input 
                            ref={inputRef}
                            value={textInput}
                            onChange={(e) => setTextInput(e.target.value)}
                            placeholder={status === 'listening' ? 'Listening...' : "Type your command..."}
                            className="flex-1"
                            disabled={status !== 'idle'}
                        />
                        <Button 
                            type="button"
                            onClick={handleListen}
                            size="icon" 
                            className={cn(
                                "rounded-full shadow-lg transition-all duration-300 transform active:scale-95 disabled:bg-primary/50",
                                status === 'listening' ? "bg-red-500 hover:bg-red-600" : "bg-primary hover:bg-primary/90"
                            )}
                            aria-label={status === 'listening' ? 'Stop listening' : 'Start listening'}
                            disabled={status === 'thinking'}
                        >
                            {status === 'listening' ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
                        </Button>
                        <Button 
                            type="submit"
                            size="icon" 
                            className="rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-all duration-300 transform active:scale-95 disabled:bg-primary/50"
                            aria-label="Send message"
                            disabled={status !== 'idle' || !textInput.trim()}
                        >
                            <Send className="size-5" />
                        </Button>
                        </form>

                        {status !== 'idle' && (
                            <Button 
                                onClick={stopInteraction}
                                variant="ghost"
                                size="icon"
                                className="absolute right-0 -top-12 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                aria-label="Stop interaction"
                            >
                                <X className="size-6" />
                            </Button>
                        )}
                    </div>
                </footer>
                </>
            );
    }
  }

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-background text-foreground p-4">
        <audio ref={audioRef} />
        <Card className="w-full max-w-2xl shadow-2xl rounded-2xl overflow-hidden bg-card">
            <CardHeader className="flex flex-row items-center justify-between border-b p-4">
                <div className="text-left">
                    <CardTitle className="text-2xl font-bold font-headline text-primary">VoiceMood AI</CardTitle>
                    <CardDescription className="mt-1">Your Command-Driven AI Assistant</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                     <Button variant="outline" size="sm" onClick={() => setView(v => v === 'chat' ? 'dashboard' : 'chat')}>
                        <BarChart2 className="mr-2 h-4 w-4" />
                        {view === 'dashboard' ? 'Chat' : 'Dashboard'}
                    </Button>
                     <Button variant="outline" size="sm" onClick={() => setView(v => v === 'links' ? 'chat' : 'links')}>
                        <Link2 className="mr-2 h-4 w-4" />
                        {view === 'links' ? 'Chat' : 'Links'}
                    </Button>
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/voice-cloning">
                        <Mic2 className="mr-2 h-4 w-4" /> Voice Cloning
                      </Link>
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                {renderView()}
            </CardContent>
        </Card>
      <p className="text-xs text-muted-foreground mt-4">Powered by Genkit & Next.js</p>
    </div>
  );
}
