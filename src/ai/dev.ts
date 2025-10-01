import { config } from 'dotenv';
config();

import '@/ai/flows/handle-ambiguous-questions.ts';
import '@/ai/flows/answer-general-knowledge-questions.ts';
import '@/ai/flows/maintain-contextual-understanding.ts';
import '@/ai/flows/tts-flow.ts';
import '@/services/weather';
import '@/ai/flows/analyze-sentiment-flow.ts';
