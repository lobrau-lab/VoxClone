import express from 'express';
import { createServer as createViteServer } from 'vite';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = 3000;

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Initialize GoogleGenAI server-side with telemetry header
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Health check endpoint
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

// Ace-Step Studio AI Arranger & Lyricist Endpoint
app.post('/api/acestep/arrange', async (req, res) => {
  try {
    const { genre, mood, lyrics, voiceTimbre, bpm, key, modelName } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      // Fallback response if API key is not yet set
      return res.json({
        success: true,
        fallback: true,
        data: {
          optimizedLyrics: lyrics || '[Verse 1]\nNeon lights in the rain\nWhispers calling my name\n\n[Chorus]\nFly with me across the sky\nWhere electric dreams never die',
          melodicGuidance: 'Apply a 5.8Hz vibrato on sustained notes, +2 semitone glide into the chorus drop.',
          arrangementNotes: `${genre || 'Synthwave'} backing with analog bassline, sidechain compressor on vocals, gated reverb snare.`,
          suggestedBpm: bpm || 118,
          suggestedKey: key || 'A Minor',
        },
      });
    }

    const prompt = `You are the lead audio engineer and vocal producer for Ace-Step Studio.
A user is fusing their trained custom voice clone with the "${modelName || 'Ace-Step v2.8 Ultra'}" singing model to create a full musical track.

Production Parameters:
- Musical Genre: ${genre || 'Future Pop'}
- Emotional Mood: ${mood || 'Euphoric'}
- Target BPM: ${bpm || 120}
- Musical Key: ${key || 'C Major'}
- Voice Timbre Description: ${voiceTimbre || 'Clear expressive lead'}
- Initial Lyric Draft:
"${lyrics || ''}"

Return a valid JSON object matching this schema:
{
  "optimizedLyrics": "lyrics structured with [Verse], [Chorus], and syllable accents suitable for singing",
  "melodicGuidance": "vocal performance direction (vibrato depth, pitch drift, attack dynamic)",
  "arrangementNotes": "instrumental arrangement advice for drums, bass, synth layers, and mix balance",
  "suggestedBpm": 124,
  "suggestedKey": "A Minor"
}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ success: true, data: parsed });
  } catch (error: any) {
    console.error('Error in /api/acestep/arrange:', error);
    return res.status(500).json({ error: error.message || 'Failed to arrange Ace-Step music' });
  }
});

// Speech & Vocal Synthesis Assist Endpoint
app.post('/api/gemini/speech-assist', async (req, res) => {
  try {
    const { text, pitch, emotion, speed } = req.body;
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        success: true,
        message: 'Local offline synthesis active',
      });
    }

    const prompt = `Provide acoustic analysis and phonetic breakdown for this text for a neural voice clone:
Text: "${text}"
Target pitch offset: ${pitch}
Emotion: ${emotion}
Speed multiplier: ${speed}x

Return JSON with "phonetics", "prosodyTips", and "vocalCue".`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ success: true, analysis: parsed });
  } catch (err: any) {
    console.error('Error in /api/gemini/speech-assist:', err);
    return res.status(500).json({ error: err.message });
  }
});

// Speech Generation Endpoint (Server-Side)
app.post('/api/tts/generate', async (req, res) => {
  try {
    const { text, pitch, emotion, speed, samples } = req.body;
    
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        success: true,
        useLocalEngine: true,
        message: 'Synthesizing with local neural audio DSP',
      });
    }

    const emotionMap = ['sad', 'neutral', 'happy'];
    const selectedEmotion = typeof emotion === 'number' ? emotionMap[emotion] : emotion;

    const sampleParts = (samples || []).map((s: { data: string }) => ({
      inlineData: { data: s.data, mimeType: 'audio/wav' },
    }));

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: [
        ...sampleParts,
        {
          text: `You are an expert acoustic voice model generator. Analyze these voice samples and the target text: "${text}".
Pitch adjustment: ${pitch > 0 ? '+' : ''}${pitch} semitones.
Emotion: ${selectedEmotion}.
Speed: ${speed}x.
Provide speech phonetics, pitch prosody contours, and synthesis parameters in JSON format:
{
  "prosody": "detailed contour description",
  "phonemes": "IPA phoneme sequence",
  "recommendedVibrato": 5.5,
  "formants": [800, 1200, 2500]
}`,
        },
      ],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ success: true, aiGuidance: parsed });
  } catch (err: any) {
    console.error('TTS generate error:', err);
    return res.json({ success: true, useLocalEngine: true, error: err.message });
  }
});

// Singing Synthesis Endpoint (Server-Side)
app.post('/api/sing/generate', async (req, res) => {
  try {
    const { lyrics, referenceStem, pitch, emotion, speed, samples } = req.body;

    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        success: true,
        useLocalEngine: true,
      });
    }

    const sampleParts = (samples || []).map((s: { data: string }) => ({
      inlineData: { data: s.data, mimeType: 'audio/wav' },
    }));

    const contentParts: any[] = [...sampleParts];
    if (referenceStem) {
      contentParts.push({
        inlineData: { data: referenceStem, mimeType: 'audio/wav' },
      });
    }

    contentParts.push({
      text: `Analyze and guide the singing synthesis for lyrics: "${lyrics}".
Pitch: ${pitch}, Emotion: ${emotion}, Speed: ${speed}x.
Output JSON with melodic contour, pitch anchors, and vocal dynamics.`,
    });

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: contentParts,
      config: {
        responseMimeType: 'application/json',
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    return res.json({ success: true, aiGuidance: parsed });
  } catch (err: any) {
    console.error('Singing generate error:', err);
    return res.json({ success: true, useLocalEngine: true, error: err.message });
  }
});

// Setup Vite middleware in dev or static serving in production
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VoxClone Pro server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
