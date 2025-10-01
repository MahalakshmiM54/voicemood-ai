// src/app/emotion-monitor/page.tsx
'use client';

import * as React from 'react';
import * as faceapi from 'face-api.js';
import Link from 'next/link';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription
} from "@/components/ui/card"
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import 'react-circular-progressbar/dist/styles.css';
import { ChevronLeft, Loader2, Play, StopCircle, VideoOff, AlertTriangle, Smile, Meh, Frown, Angry, CircleHelp, CircleSlash2, ShieldAlert, Sun } from 'lucide-react';
import { cn } from '@/lib/utils';


type Emotion = 'neutral' | 'happy' | 'sad' | 'angry' | 'fearful' | 'disgusted' | 'surprised';
type Detection = {
    emotion: Emotion;
    confidence: number;
};
type AllDetections = { [key in Emotion]: number };

const emotionConfig: { [key in Emotion]: { emoji: string; color: string; icon: React.ReactNode } } = {
  happy: { emoji: '😄', color: 'rgb(52, 211, 153)', icon: <Smile/> },
  sad: { emoji: '😢', color: 'rgb(59, 130, 246)', icon: <Frown/> },
  angry: { emoji: '😠', color: 'rgb(239, 68, 68)', icon: <Angry/> },
  surprised: { emoji: '😮', color: 'rgb(251, 191, 36)', icon: <CircleHelp/> },
  disgusted: { emoji: '🤢', color: 'rgb(132, 204, 22)', icon: <CircleSlash2/> },
  fearful: { emoji: '😨', color: 'rgb(168, 85, 247)', icon: <ShieldAlert/> },
  neutral: { emoji: '😐', color: 'rgb(156, 163, 175)', icon: <Meh/> },
};


export default function EmotionMonitorPage() {
    const [modelsLoaded, setModelsLoaded] = React.useState(false);
    const [showConsent, setShowConsent] = React.useState(true);
    const [monitoring, setMonitoring] = React.useState(false);
    const [dominantEmotion, setDominantEmotion] = React.useState<Detection | null>(null);
    const [allEmotions, setAllEmotions] = React.useState<AllDetections | null>(null);
    const [faceDetected, setFaceDetected] = React.useState(true);
    const [lowLight, setLowLight] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    const videoRef = React.useRef<HTMLVideoElement>(null);
    const canvasRef = React.useRef<HTMLCanvasElement>(null);
    const intervalRef = React.useRef<NodeJS.Timeout>();

    const { toast } = useToast();

    React.useEffect(() => {
        const loadModels = async () => {
            const MODEL_URL = '/models';
            try {
                await Promise.all([
                    faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                    faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
                    faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
                    faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL),
                ]);
                setModelsLoaded(true);
            } catch (e) {
                console.error("Error loading models", e);
                setError("Failed to load AI models. Please refresh the page.");
            }
        };
        loadModels();
        return () => {
            stopMonitoring();
        };
    }, []);

    const startMonitoring = async () => {
        setShowConsent(false);
        setError(null);
        if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
            try {
                const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
                if (videoRef.current) {
                    videoRef.current.srcObject = stream;
                    setMonitoring(true);
                }
            } catch (err) {
                console.error("Camera access denied:", err);
                setError("Camera access denied. Please enable camera permissions in your browser settings and refresh the page.");
                setMonitoring(false);
            }
        } else {
            setError("Your browser does not support camera access.");
        }
    };
    
    const stopMonitoring = () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
            videoRef.current.srcObject = null;
        }
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
        }
        setMonitoring(false);
        setDominantEmotion(null);
        setAllEmotions(null);
        setFaceDetected(true);
    };

    const handleVideoPlay = () => {
        intervalRef.current = setInterval(async () => {
            if (canvasRef.current && videoRef.current && videoRef.current.readyState === 4) {
                canvasRef.current.innerHTML = faceapi.createCanvasFromMedia(videoRef.current) as any;
                const displaySize = { width: videoRef.current.videoWidth, height: videoRef.current.videoHeight };
                faceapi.matchDimensions(canvasRef.current, displaySize);

                const detections = await faceapi.detectAllFaces(videoRef.current, new faceapi.TinyFaceDetectorOptions()).withFaceLandmarks().withFaceExpressions();
                
                const resizedDetections = faceapi.resizeResults(detections, displaySize);
                const context = canvasRef.current.getContext('2d');
                context?.clearRect(0, 0, displaySize.width, displaySize.height);

                if (resizedDetections && resizedDetections.length > 0) {
                    setFaceDetected(true);
                    // Draw bounding box
                    faceapi.draw.drawDetections(canvasRef.current, resizedDetections.map(d => d.detection));

                    const expressions = resizedDetections[0].expressions;
                    const allEmotionsData = expressions as AllDetections;
                    setAllEmotions(allEmotionsData);

                    const dominant = Object.entries(expressions).reduce((a, b) => a[1] > b[1] ? a : b);
                    setDominantEmotion({ emotion: dominant[0] as Emotion, confidence: dominant[1] });

                    // Simple low light detection
                    const p = context?.getImageData(0, 0, 10, 10).data;
                    let sum = 0;
                    if (p) {
                      for (let i = 0; i < p.length; i += 4) {
                          sum += (p[i] + p[i+1] + p[i+2]) / 3;
                      }
                      const avg = sum / (p.length / 4);
                      setLowLight(avg < 50);
                    }

                } else {
                    setFaceDetected(false);
                    setDominantEmotion(null);
                    setAllEmotions(null);
                }
            }
        }, 100); // ~10 FPS
    };

    return (
        <div className="min-h-screen bg-gray-900 text-white p-4 md:p-8 font-sans">
            {!modelsLoaded && (
                <div className="fixed inset-0 bg-gray-900 bg-opacity-80 flex flex-col items-center justify-center z-50">
                    <Loader2 className="w-16 h-16 animate-spin text-indigo-400 mb-4" />
                    <p className="text-xl">Loading AI Models...</p>
                </div>
            )}
             <AlertDialog open={showConsent} onOpenChange={setShowConsent}>
                <AlertDialogContent className="bg-gray-800 border-gray-700 text-white">
                    <AlertDialogHeader>
                    <AlertDialogTitle className="text-xl">Analyze Your Emotions</AlertDialogTitle>
                    <AlertDialogDescription className="text-gray-400 pt-2">
                        This feature requires camera access to analyze your facial expressions in real-time.
                        <br/><br/>
                        <strong className="text-indigo-400">Important:</strong> Your video feed is processed entirely on your device and is <strong className="underline">NEVER</strong> streamed, recorded, or stored.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel asChild>
                       <Link href="/"><Button variant="outline" className="text-white border-gray-600 hover:bg-gray-700">Not Now</Button></Link>
                    </AlertDialogCancel>
                    <AlertDialogAction onClick={startMonitoring} className="bg-indigo-500 hover:bg-indigo-600">
                        Grant Camera Access & Start
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            <AlertDialog open={!!error}>
                <AlertDialogContent className="bg-gray-800 border-gray-700 text-white">
                    <AlertDialogHeader>
                        <AlertDialogTitle className="text-xl text-red-500 flex items-center gap-2"><AlertTriangle/>Camera Error</AlertDialogTitle>
                        <AlertDialogDescription className="text-gray-400 pt-2">
                            {error}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction asChild>
                            <Link href="/"><Button variant="outline" className="text-white border-gray-600 hover:bg-gray-700">Back to Home</Button></Link>
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            
            <div className="max-w-7xl mx-auto">
                 <header className="mb-8 flex justify-between items-center">
                    <div>
                        <Link href="/" className="flex items-center text-sm text-gray-400 hover:text-white mb-4">
                            <ChevronLeft className="w-4 h-4 mr-1" />
                            Back to Home
                        </Link>
                        <h1 className="text-4xl font-bold font-headline text-indigo-400">Emotion Monitor</h1>
                        <p className="text-gray-400 mt-2">
                            Real-time facial sentiment analysis, processed on your device.
                        </p>
                    </div>
                    <Button onClick={() => monitoring ? stopMonitoring() : startMonitoring()} disabled={!modelsLoaded} className="w-48 text-lg py-6">
                        {monitoring ? <StopCircle className="mr-2"/> : <Play className="mr-2"/>}
                        {monitoring ? 'Stop Monitoring' : 'Start Monitoring'}
                    </Button>
                </header>

                <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 relative aspect-video bg-gray-800 border border-gray-700 rounded-lg flex items-center justify-center overflow-hidden">
                        <video ref={videoRef} onPlay={handleVideoPlay} autoPlay muted playsInline className="w-full h-full object-cover" />
                        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full"/>

                        {monitoring && lowLight && (
                            <div className="absolute top-2 left-2 bg-yellow-500/20 text-yellow-300 text-xs px-2 py-1 rounded-full flex items-center gap-1">
                                <Sun className="h-3 w-3"/> Low Light Detected
                            </div>
                        )}
                        
                        {!monitoring && !error && (
                            <div className="text-gray-500 flex flex-col items-center">
                                <VideoOff className="w-24 h-24 mb-4"/>
                                <p>Monitoring is off. Press "Start" to begin.</p>
                            </div>
                        )}
                         {monitoring && !faceDetected && (
                            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-center p-4">
                                <p className="text-lg">Face not detected.</p>
                                <p className="text-sm text-gray-300">Please ensure you are well-lit and facing the camera.</p>
                            </div>
                        )}
                        <div className="absolute bottom-4 text-7xl opacity-80 transition-transform duration-300">
                           {dominantEmotion ? emotionConfig[dominantEmotion.emotion].emoji : '🤔'}
                        </div>
                    </div>

                    <div className="space-y-6">
                        <Card className="bg-gray-800/50 border-gray-700">
                            <CardHeader>
                                <CardTitle>Dominant Emotion</CardTitle>
                                <CardDescription>The most prominent emotion detected right now.</CardDescription>
                            </CardHeader>
                            <CardContent className="flex items-center justify-around">
                                {dominantEmotion ? (
                                    <>
                                        <div className="w-32 h-32">
                                            <CircularProgressbar
                                                value={dominantEmotion.confidence * 100}
                                                text={`${Math.round(dominantEmotion.confidence * 100)}%`}
                                                styles={buildStyles({
                                                    pathColor: emotionConfig[dominantEmotion.emotion].color,
                                                    textColor: '#FFF',
                                                    trailColor: '#4A5568',
                                                    backgroundColor: '#3e98c7',
                                                })}
                                            />
                                        </div>
                                        <div className="text-center">
                                            <div style={{ color: emotionConfig[dominantEmotion.emotion].color }} className="text-8xl">
                                                {emotionConfig[dominantEmotion.emotion].icon}
                                            </div>
                                            <p className="text-2xl font-bold capitalize mt-2" style={{color: emotionConfig[dominantEmotion.emotion].color}}>
                                                {dominantEmotion.emotion}
                                            </p>
                                        </div>
                                    </>
                                ) : (
                                    <div className="text-center text-gray-500 py-10">
                                        <p>Awaiting analysis...</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                        <Card className="bg-gray-800/50 border-gray-700">
                            <CardHeader>
                                <CardTitle>Full Emotion Breakdown</CardTitle>
                                <CardDescription>Confidence scores for all detected emotions.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                {allEmotions ? (
                                    <ul className="space-y-3">
                                        {Object.entries(allEmotions).sort((a,b) => b[1] - a[1]).map(([emotion, value]) => (
                                            <li key={emotion}>
                                                <div className="flex justify-between items-center mb-1 text-sm">
                                                    <span className="capitalize font-medium">{emotion}</span>
                                                    <span>{Math.round(value * 100)}%</span>
                                                </div>
                                                <div className="w-full bg-gray-700 rounded-full h-2.5">
                                                    <div
                                                        className="h-2.5 rounded-full transition-all duration-200"
                                                        style={{ width: `${value * 100}%`, backgroundColor: emotionConfig[emotion as Emotion].color }}
                                                    ></div>
                                                </div>
                                            </li>
                                        ))}
                                    </ul>
                                ) : (
                                    <div className="text-center text-gray-500 py-8">
                                        <p>No data available.</p>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>
                </main>
            </div>
        </div>
    );
}
