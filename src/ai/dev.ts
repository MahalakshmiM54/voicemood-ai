import { config } from 'dotenv';
config();

import '@/ai/flows/handle-ambiguous-questions.ts';
import '@/ai/flows/answer-general-knowledge-questions.ts';
import '@/ai/flows/maintain-contextual-understanding.ts';
import '@/services/weather';
