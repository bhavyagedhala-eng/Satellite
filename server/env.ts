import dotenv from 'dotenv';

dotenv.config();

export interface AppConfig {
  port: number;
  host: string;
  frontendOrigin: string;
  groqApiKey: string;
  groqModel: string;
  hindsightBaseUrl: string;
  hindsightBankId: string;
  hindsightApiKey: string;
  bandApiKey: string;
  bandRoomId: string;
  bandBaseUrl: string;
}

export function loadConfig(): AppConfig {
  return {
    port: Number(process.env.PORT ?? 3001),
    host: process.env.HOST ?? '127.0.0.1',
    frontendOrigin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173',
    groqApiKey: (process.env.GROQ_API_KEY ?? '').trim(),
    groqModel: (process.env.GROQ_MODEL ?? 'openai/gpt-oss-120b').trim(),
    hindsightBaseUrl: (process.env.HINDSIGHT_BASE_URL ?? 'http://127.0.0.1:8888').trim(),
    hindsightBankId: (process.env.HINDSIGHT_BANK_ID ?? 'meridian-orbital').trim(),
    hindsightApiKey: (process.env.HINDSIGHT_API_KEY ?? '').trim(),
    bandApiKey: (process.env.BAND_API_KEY ?? '').trim(),
    bandRoomId: (process.env.BAND_ROOM_ID ?? '').trim(),
    bandBaseUrl: (process.env.BAND_BASE_URL ?? 'https://api.band.ai').trim(),
  };
}
