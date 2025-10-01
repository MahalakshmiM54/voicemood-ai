// src/app/page.tsx
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { VoiceAssistant } from '@/components/voice-assistant';

export default function Home() {
  return (
    <main className="relative">
      <div className="absolute top-4 right-4 z-10 flex gap-2">
        <Link href="/voice-cloning" passHref>
          <Button variant="outline">
            Go to Voice Cloning Studio
          </Button>
        </Link>
        <Link href="/image-generator" passHref>
          <Button variant="outline">
            Go to Image Generator
          </Button>
        </Link>
        <Link href="/emotion-monitor" passHref>
          <Button variant="outline">
            Go to Emotion Monitor
          </Button>
        </Link>
      </div>
      <VoiceAssistant />
    </main>
  );
}
