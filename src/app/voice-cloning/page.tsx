// src/app/voice-cloning/page.tsx
'use client';

import { useState } from 'react';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
  CardFooter,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  FileUp,
  Loader2,
  Mic,
  Play,
  PlusCircle,
  Trash2,
  ChevronRight,
  ShieldCheck,
  Info
} from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';

type VoiceClone = {
  id: string;
  name: string;
  status: 'processing' | 'ready' | 'failed';
  date: string;
};

export default function VoiceCloningPage() {
  const [clonedVoices, setClonedVoices] = useState<VoiceClone[]>([]);
  const [isCloning, setIsCloning] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [newVoiceName, setNewVoiceName] = useState('');
  const { toast } = useToast();

  const handleCreateClone = async () => {
    if (!newVoiceName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Voice name is required',
        description: 'Please provide a name for your new voice clone.',
      });
      return;
    }

    setIsCloning(true);
    setUploadProgress(0);

    // Simulate upload and processing
    const uploadInterval = setInterval(() => {
      setUploadProgress(prev => {
        if (prev >= 100) {
          clearInterval(uploadInterval);
          return 100;
        }
        return prev + 10;
      });
    }, 200);

    setTimeout(() => {
      const newClone: VoiceClone = {
        id: `clone_${Date.now()}`,
        name: newVoiceName,
        status: 'ready',
        date: new Date().toLocaleDateString(),
      };
      setClonedVoices(prev => [newClone, ...prev]);
      setIsCloning(false);
      setNewVoiceName('');
      toast({
        title: 'Voice Clone Ready!',
        description: `Your new voice "${newVoiceName}" has been successfully created.`,
      });
    }, 2500);
  };
  
  const handleDeleteVoice = (id: string) => {
    setClonedVoices(voices => voices.filter(v => v.id !== id));
    toast({
        title: 'Voice Deleted',
        description: 'The selected voice clone has been removed.',
    })
  }

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="mb-8">
            <Link href="/" className="flex items-center text-sm text-muted-foreground hover:text-foreground mb-4">
                <ChevronRight className="w-4 h-4 mr-1 transform rotate-180" />
                Back to Voice Assistant
            </Link>
            <h1 className="text-4xl font-bold font-headline text-primary">Voice Cloning</h1>
            <p className="text-muted-foreground mt-2">
                Create, manage, and use your AI-powered verbal twins.
            </p>
        </header>

        <main className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Create a New Voice Clone</CardTitle>
              <CardDescription>
                Upload a high-quality audio sample (at least 30 seconds, clear, without background noise) to create a new voice clone.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="voice-name">Voice Name</Label>
                    <Input id="voice-name" placeholder="e.g., 'My Podcast Voice'" value={newVoiceName} onChange={e => setNewVoiceName(e.target.value)} disabled={isCloning} />
                </div>
                <div className="space-y-2">
                    <Label>Audio Sample</Label>
                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" disabled={isCloning} onClick={() => document.getElementById('file-upload')?.click()}>
                        <FileUp className="mr-2 h-4 w-4" />
                        Upload File
                        </Button>
                        <Input id="file-upload" type="file" className="hidden" accept="audio/*" />
                        <Button variant="outline" disabled={isCloning}>
                        <Mic className="mr-2 h-4 w-4" />
                        Record Audio
                        </Button>
                    </div>
                    <p className="text-xs text-muted-foreground">Supports .mp3, .wav, .flac formats. Max file size: 25MB.</p>
                </div>
                 {isCloning && (
                    <div className="space-y-2">
                        <Label>Cloning Progress</Label>
                        <Progress value={uploadProgress} className="w-full" />
                        <p className="text-sm text-muted-foreground">{uploadProgress < 100 ? `Uploading... ${uploadProgress}%` : "Processing audio..."}</p>
                    </div>
                )}
            </CardContent>
            <CardFooter>
              <Button size="lg" onClick={handleCreateClone} disabled={isCloning}>
                {isCloning ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Creating Clone...
                  </>
                ) : (
                  <>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Create Voice Clone
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>

          <Alert>
            <ShieldCheck className="h-4 w-4" />
            <AlertTitle>Your Data is Secure</AlertTitle>
            <AlertDescription>
              Your voice data is used solely for the purpose of creating your voice clone and is not shared with third parties.
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle>My Voices</CardTitle>
              <CardDescription>
                Manage your existing voice clones. You can use them in the Verbal Twin Studio.
              </CardDescription>
            </CardHeader>
            <CardContent>
              {clonedVoices.length > 0 ? (
                <ul className="space-y-3">
                  {clonedVoices.map(voice => (
                    <li key={voice.id} className="flex items-center justify-between p-3 rounded-lg bg-secondary">
                      <div className="flex items-center gap-4">
                        <div className="flex items-center justify-center h-10 w-10 rounded-full bg-primary/20 text-primary">
                          <Mic className="h-5 w-5" />
                        </div>
                        <div>
                          <p className="font-medium">{voice.name}</p>
                          <p className="text-sm text-muted-foreground">
                            Created: {voice.date} &bull; Status: {' '}
                            <span className={voice.status === 'ready' ? 'text-green-500' : 'text-amber-500'}>
                                {voice.status.charAt(0).toUpperCase() + voice.status.slice(1)}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Link href="/verbal-twin-studio" passHref>
                           <Button variant="outline" size="sm" disabled={voice.status !== 'ready'}>
                            Use in Studio
                            <ChevronRight className="h-4 w-4 ml-1" />
                           </Button>
                        </Link>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteVoice(voice.id)}>
                          <Trash2 className="h-5 w-5 text-destructive" />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="text-center py-8 text-muted-foreground border-2 border-dashed rounded-lg">
                  <Info className="mx-auto h-8 w-8 mb-2" />
                  <p>You haven't created any voice clones yet.</p>
                  <p className="text-sm">Use the form above to get started.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  );
}
