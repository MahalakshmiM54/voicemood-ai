import { config } from 'dotenv';
config();

import '@/ai/flows/handle-ambiguous-questions.ts';
import '@/ai/flows/answer-general-knowledge-questions.ts';
import '@/ai/flows/maintain-contextual-understanding.ts';
import '@/ai/flows/tts-flow.ts';
import '@/ai/flows/image-generation-flow.ts';
import '@/services/weather';
