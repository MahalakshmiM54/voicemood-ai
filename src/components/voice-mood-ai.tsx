
'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { Bot, Loader2, Mic, Send, User, X, BarChart2, MessageSquare, Volume2, Play, Mic2 } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getAIResponseWithSentiment, type Message, type AIResponse } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';
import { ResponsiveContainer, BarChart, XAxis, YAxis, Tooltip, Bar } from 'recharts';
import { analyzeSentiment, Sentiment } from '@/ai/flows/analyze-sentiment-flow';


type Status = 'idle' | 'listening' | 'thinking';
type View = 'chat' | 'dashboard';

let SpeechRecognition: any = null;
if (typeof window !== 'undefined') {
  SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
}

const sentimentColors: Record<Sentiment, string> = {
    'Calm': 'hsl(var(--chart-2))',
    'Anxious/Urgent': 'hsl(var(--chart-5))',
    'Confused': 'hsl(var(--chart-4))',
    'Neutral': 'hsl(var(--muted))',
};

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

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('div');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, status]);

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
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setTextInput('');
    setStatus('thinking');

    try {
        const result: AIResponse = await getAIResponseWithSentiment(newMessages);
        const finalUserMessage: Message = { ...userMessage, sentiment: result.sentiment };
        const assistantMessage: Message = { role: 'assistant', content: result.response };
        
        setMessages(prev => [...prev.slice(0, -1), finalUserMessage, assistantMessage]);
        
        if (result.audioUrl) {
            playAudio(result.audioUrl);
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

  const dashboardData = useMemo(() => {
    const userQueries = messages.filter(m => m.role === 'user' && m.sentiment);
    const sentimentCounts = userQueries.reduce((acc, msg) => {
        if(msg.sentiment) {
            acc[msg.sentiment] = (acc[msg.sentiment] || 0) + 1;
        }
        return acc;
    }, {} as Record<Sentiment, number>);

    const total = userQueries.length;
    if (total === 0) {
        return {
            totalUserQueries: 0,
            sentimentDistribution: [],
        };
    }

    const distribution = (Object.keys(sentimentColors) as Sentiment[]).map(sentiment => ({
        name: sentiment,
        value: ((sentimentCounts[sentiment] || 0) / total) * 100,
        fill: sentimentColors[sentiment],
    }));

    return {
        totalUserQueries: total,
        sentimentDistribution: distribution,
    }
  }, [messages]);

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-background text-foreground p-4">
        <audio ref={audioRef} />
        <Card className="w-full max-w-2xl shadow-2xl rounded-2xl overflow-hidden bg-card">
            <CardHeader className="flex flex-row items-center justify-between border-b p-4">
                <div className="text-left">
                    <CardTitle className="text-2xl font-bold font-headline text-primary">Verity Voice</CardTitle>
                    <CardDescription className="mt-1">Your General Knowledge Oracle</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" asChild>
                      <Link href="/voice-cloning">
                        <Mic2 className="mr-2 h-4 w-4" /> Voice Cloning
                      </Link>
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setView(v => v === 'chat' ? 'dashboard' : 'chat')}>
                        {view === 'chat' ? <BarChart2 className="mr-2 h-4 w-4" /> : <MessageSquare className="mr-2 h-4 w-4" />}
                        {view === 'chat' ? 'Dashboard' : 'Chat'}
                    </Button>
                </div>
            </CardHeader>
            <CardContent className="p-0">
                {view === 'chat' ? (
                    <>
                    <ScrollArea className="h-[60vh]" ref={scrollAreaRef}>
                        <div className="p-6 space-y-6">
                        {messages.length === 0 && (
                            <div className="flex flex-col items-center justify-center h-full text-center text-muted-foreground pt-12">
                                <Bot className="size-12 mb-4 opacity-50" />
                                <p>I am Verity, your personal oracle. <br/> Press the microphone or type a message to begin.</p>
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
                                {msg.role === 'user' && msg.sentiment && msg.sentiment !== 'Neutral' && (
                                    <div className="absolute -top-2 -left-2 text-xs rounded-full px-2 py-0.5" style={{ backgroundColor: sentimentColors[msg.sentiment] }}>
                                        {msg.sentiment}
                                    </div>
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
                                placeholder={status === 'listening' ? 'Listening...' : "Type your message..."}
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
                ) : (
                    <div className="p-6 h-[calc(60vh+85px)]">
                        <h3 className="text-lg font-semibold mb-4">Mood Analytics</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle>Total User Queries</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-4xl font-bold">{dashboardData.totalUserQueries}</p>
                                </CardContent>
                            </Card>
                        </div>
                        <h3 className="text-lg font-semibold mb-4">Sentiment Distribution</h3>
                        <div className="h-64">
                            {dashboardData.totalUserQueries > 0 ? (
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={dashboardData.sentimentDistribution} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                                        <XAxis dataKey="name" />
                                        <YAxis unit="%" />
                                        <Tooltip
                                            contentStyle={{
                                                background: "hsl(var(--background))",
                                                border: "1px solid hsl(var(--border))",
                                            }}
                                            formatter={(value: number) => [`${value.toFixed(1)}%`, 'Percentage']}
                                        />
                                        <Bar dataKey="value" barSize={40} />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="flex items-center justify-center h-full text-muted-foreground">
                                    <p>No sentiment data yet. Start a conversation to see analytics.</p>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
      <p className="text-xs text-muted-foreground mt-4">Powered by Genkit & Next.js</p>
    </div>
  );
}
