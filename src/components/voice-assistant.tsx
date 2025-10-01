"use client";

import { useState, useEffect, useRef } from 'react';
import { Bot, Loader2, Mic, Send, User, Volume2, X } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { getAIResponse, type Message } from '@/app/actions';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { Input } from './ui/input';

type Status = 'idle' | 'listening' | 'thinking' | 'speaking' | 'error';

let SpeechRecognition: any = null;
if (typeof window !== 'undefined') {
  SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
}

export function VoiceAssistant() {
  const [status, setStatus] = useState<Status>('idle');
  const [messages, setMessages] = useState<Message[]>([]);
  const [transcript, setTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const recognitionRef = useRef<any | null>(null);
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight;
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, transcript]);

  useEffect(() => {
    if (status === 'idle') {
      inputRef.current?.focus();
    }
  }, [status]);

  useEffect(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.getVoices();
      };
    }
  }, []);

  const handleListen = async () => {
    if (status === 'listening') {
      recognitionRef.current?.stop();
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
    
    setTranscript('');
    recognitionRef.current = new SpeechRecognition();
    recognitionRef.current.continuous = true;
    recognitionRef.current.interimResults = true;

    recognitionRef.current.onresult = (event: any) => {
      let finalTranscript = '';
      for (let i = 0; i < event.results.length; i++) {
        finalTranscript += event.results[i][0].transcript;
      }
      setTranscript(finalTranscript);
    };

    recognitionRef.current.onend = () => {
      setStatus('thinking');
    };

    recognitionRef.current.onerror = (event: any) => {
      console.error('Speech recognition error', event.error);
      toast({
        variant: 'destructive',
        title: 'Recognition Error',
        description: event.error === 'not-allowed' ? 'Microphone access was denied.' : `An error occurred: ${event.error}`,
      });
      setStatus('error');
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
      setStatus('error');
    }
  };

  const handleTextSubmit = async (e?: React.FormEvent<HTMLFormElement>) => {
    if (e) e.preventDefault();
    if (!textInput.trim() || status !== 'idle') return;

    const userMessage: Message = { role: 'user', content: textInput };
    setMessages(prev => [...prev, userMessage]);
    setTextInput('');
    setStatus('thinking');
    
    getAIResponse([...messages, userMessage]).then((aiResponse) => {
      speak(aiResponse);
    }).catch(err => {
      console.error("Error getting AI response", err);
      toast({ variant: 'destructive', title: 'AI Error', description: 'Failed to get a response.' });
      setStatus('error');
    });
  };

  const speak = (text: string) => {
    if (typeof window === 'undefined' || !window.speechSynthesis) {
      toast({ variant: 'destructive', title: 'TTS Not Supported' });
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);
      setStatus('idle');
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    
    const voices = window.speechSynthesis.getVoices();
    let selectedVoice = voices.find(v => v.name === 'Google US English') || voices.find(v => v.lang.startsWith('en-US') && v.name.includes('Female')) || voices.find(v => v.lang.startsWith('en-US'));
    utterance.voice = selectedVoice || voices.find(v => v.lang.startsWith('en-US')) || voices[0];
    utterance.pitch = 1;
    utterance.rate = 1;

    utterance.onstart = () => {
      setStatus('speaking');
    };

    utterance.onend = () => {
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);
      setStatus('idle');
    };

    utterance.onerror = (event) => {
      console.error('Speech synthesis error', event.error);
      toast({ variant: 'destructive', title: 'Speech Error', description: 'Could not play audio.' });
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);
      setStatus('idle');
    };

    window.speechSynthesis.speak(utterance);
  };
  
  useEffect(() => {
    if (status === 'thinking' && transcript) {
      if (!transcript.trim()) {
        setStatus('idle');
        setTranscript('');
        return;
      }

      const userMessage: Message = { role: 'user', content: transcript };
      const newMessages = [...messages, userMessage];
      setMessages(newMessages);
      setTranscript('');

      getAIResponse(newMessages).then((aiResponse) => {
        speak(aiResponse);
      }).catch(err => {
        console.error("Error getting AI response", err);
        toast({ variant: 'destructive', title: 'AI Error', description: 'Failed to get a response.' });
        setStatus('error');
      });
    } else if (status === 'error') {
      setTimeout(() => setStatus('idle'), 2000);
    }
  }, [status, transcript]);

  const stopInteraction = () => {
    if (recognitionRef.current) {
      recognitionRef.current.abort();
    }
    window.speechSynthesis.cancel();
    setStatus('idle');
    setTranscript('');
  };

  const renderStatusIndicator = () => {
    const commonClasses = "text-sm font-medium h-5 transition-opacity duration-300 mb-2";
    if (status === 'listening') return <p className={commonClasses}>Listening...</p>;
    if (status === 'thinking') return <p className={commonClasses}>Thinking...</p>;
    if (status === 'speaking') return <p className={commonClasses}>Speaking...</p>;
    if (status === 'error') return <p className={cn(commonClasses, "text-destructive")}>Error. Please try again.</p>;
    return <p className={cn(commonClasses, "text-muted-foreground")}>Ask me anything or type below</p>;
  };

  return (
    <div className="flex flex-col items-center justify-center w-full min-h-screen bg-background text-foreground p-4">
      <Card className="w-full max-w-2xl shadow-2xl rounded-2xl overflow-hidden bg-card">
        <CardContent className="p-0">
          <header className="p-6 text-center border-b">
            <h1 className="text-3xl font-bold font-headline text-primary">Verity Voice</h1>
            <p className="text-muted-foreground mt-1">Your General Knowledge AI Assistant</p>
          </header>
          
          <ScrollArea className="h-[50vh]" ref={scrollAreaRef}>
            <div className="p-6 space-y-6">
              {messages.length === 0 && !transcript && (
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
                  <div className={cn("max-w-[80%] rounded-xl p-3 px-4 text-sm shadow-md", msg.role === 'user' ? 'bg-primary text-primary-foreground rounded-br-none' : 'bg-secondary rounded-bl-none')}>
                    {msg.content}
                  </div>
                  {msg.role === 'user' && (
                    <Avatar className="size-9">
                      <AvatarFallback><User /></AvatarFallback>
                    </Avatar>
                  )}
                </div>
              ))}
              {transcript && status === 'listening' && (
                <div className="flex items-start gap-3 justify-end animate-pulse">
                  <div className="max-w-[80%] rounded-xl p-3 px-4 text-sm shadow-md bg-primary/80 text-primary-foreground rounded-br-none italic">
                    {transcript}
                  </div>
                   <Avatar className="size-9">
                      <AvatarFallback><User /></AvatarFallback>
                    </Avatar>
                </div>
              )}
            </div>
          </ScrollArea>

          <footer className="p-6 border-t bg-background/50 flex flex-col items-center justify-center space-y-4">
              {renderStatusIndicator()}
              <div className="relative flex items-center justify-center w-full">
                <form onSubmit={handleTextSubmit} className="flex gap-2 w-full max-w-md">
                   <Input 
                    ref={inputRef}
                    value={textInput}
                    onChange={(e) => setTextInput(e.target.value)}
                    placeholder="Type your message..."
                    className="flex-1"
                    disabled={status !== 'idle'}
                  />
                  <Button 
                    type="button"
                    onClick={handleListen}
                    size="icon" 
                    className="rounded-full shadow-lg bg-primary hover:bg-primary/90 transition-all duration-300 transform active:scale-95 disabled:bg-primary/50"
                    aria-label={status === 'listening' ? 'Stop listening' : 'Start listening'}
                    disabled={status !== 'idle' && status !== 'listening'}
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

                {(status === 'listening' || status === 'speaking') && (
                    <Button 
                        onClick={stopInteraction}
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 -top-10 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Stop interaction"
                    >
                        <X className="size-6" />
                    </Button>
                )}
              </div>
          </footer>
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground mt-4">Powered by Genkit & Next.js</p>
    </div>
  );
}
