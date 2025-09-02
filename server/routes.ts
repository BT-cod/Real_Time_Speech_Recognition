import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { insertSubtitleSessionSchema, insertTranscriptSchema } from "@shared/schema";
import { z } from "zod";

interface TranslationRequest {
  text: string;
  source: string;
  target: string;
}

// Rate limiting for translation requests
const translationRequestCache = new Map<string, { timestamp: number; result: string }>();
const RATE_LIMIT_MS = 2000; // 2 seconds between requests
const CACHE_DURATION_MS = 60000; // Cache for 1 minute

async function translateText(text: string, source: string, target: string): Promise<string> {
  const cacheKey = `${source}-${target}-${text.toLowerCase().trim()}`;
  const now = Date.now();
  
  // Check cache first
  const cached = translationRequestCache.get(cacheKey);
  if (cached && (now - cached.timestamp) < CACHE_DURATION_MS) {
    console.log('Using cached translation');
    return cached.result;
  }
  
  // Check if we're being rate limited
  const recentRequests = Array.from(translationRequestCache.values())
    .filter(entry => (now - entry.timestamp) < RATE_LIMIT_MS);
  
  if (recentRequests.length > 3) {
    console.log('Rate limiting translation request');
    return text; // Return original text if rate limited
  }

  try {
    // Use LibreTranslate API - fallback to a public instance
    const libretranslateUrl = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com/translate';
    const apiKey = process.env.LIBRETRANSLATE_API_KEY || undefined;
    
    const requestBody: any = {
      q: text,
      source: source,
      target: target,
      format: 'text'
    };
    
    if (apiKey) {
      requestBody.api_key = apiKey;
    }

    const response = await fetch(libretranslateUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!response.ok) {
      if (response.status === 429 || response.status === 403) {
        console.log(`Translation API error ${response.status}, using original text`);
        return text;
      }
      throw new Error(`Translation API error: ${response.status}`);
    }

    const result = await response.json();
    const translatedText = result.translatedText || text;
    
    // Cache the result
    translationRequestCache.set(cacheKey, {
      timestamp: now,
      result: translatedText
    });
    
    return translatedText;
  } catch (error) {
    console.error('Translation error:', error);
    return text; // Return original text if translation fails
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Create subtitle session
  app.post("/api/sessions", async (req, res) => {
    try {
      const sessionData = insertSubtitleSessionSchema.parse(req.body);
      const session = await storage.createSubtitleSession(sessionData);
      res.json(session);
    } catch (error) {
      console.error('Error creating session:', error);
      res.status(400).json({ error: 'Invalid session data' });
    }
  });

  // Get session by ID
  app.get("/api/sessions/:id", async (req, res) => {
    try {
      const session = await storage.getSubtitleSession(req.params.id);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      res.json(session);
    } catch (error) {
      console.error('Error fetching session:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Update session
  app.patch("/api/sessions/:id", async (req, res) => {
    try {
      const updates = req.body;
      const session = await storage.updateSubtitleSession(req.params.id, updates);
      if (!session) {
        return res.status(404).json({ error: 'Session not found' });
      }
      res.json(session);
    } catch (error) {
      console.error('Error updating session:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get transcripts for session
  app.get("/api/sessions/:id/transcripts", async (req, res) => {
    try {
      const transcripts = await storage.getTranscriptsBySession(req.params.id);
      res.json(transcripts);
    } catch (error) {
      console.error('Error fetching transcripts:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Translation endpoint
  app.post("/api/translate", async (req, res) => {
    try {
      const { text, source, target } = req.body as TranslationRequest;
      
      if (!text || !source || !target) {
        return res.status(400).json({ error: 'Missing required fields: text, source, target' });
      }

      const translatedText = await translateText(text, source, target);
      res.json({ translatedText, originalText: text, source, target });
    } catch (error) {
      console.error('Translation error:', error);
      res.status(500).json({ error: 'Translation failed' });
    }
  });

  // Check LibreTranslate API status
  app.get("/api/translate/status", async (req, res) => {
    try {
      const libretranslateUrl = process.env.LIBRETRANSLATE_URL || 'https://libretranslate.com';
      const response = await fetch(`${libretranslateUrl}/languages`);
      const languages = await response.json();
      res.json({ status: 'connected', languages });
    } catch (error) {
      console.error('LibreTranslate status check failed:', error);
      res.status(500).json({ status: 'disconnected', error: 'Cannot connect to translation service' });
    }
  });

  const httpServer = createServer(app);

  // WebSocket server for real-time subtitles
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    console.log('Client connected to WebSocket');

    ws.on('message', async (message) => {
      try {
        const data = JSON.parse(message.toString());
        
        switch (data.type) {
          case 'transcript':
            // Store transcript and broadcast to all clients
            if (data.sessionId && data.text) {
              const transcript = await storage.createTranscript({
                sessionId: data.sessionId,
                originalText: data.text,
                confidence: data.confidence || '1.0',
                translatedText: null,
              });

              // Broadcast to all connected clients
              wss.clients.forEach((client) => {
                if (client.readyState === WebSocket.OPEN) {
                  client.send(JSON.stringify({
                    type: 'transcript',
                    transcript: transcript
                  }));
                }
              });
            }
            break;

          case 'translation':
            // Handle translation request
            if (data.text && data.source && data.target) {
              const translatedText = await translateText(data.text, data.source, data.target);
              
              // Send translation back to requesting client
              if (ws.readyState === WebSocket.OPEN) {
                ws.send(JSON.stringify({
                  type: 'translation',
                  originalText: data.text,
                  translatedText: translatedText,
                  source: data.source,
                  target: data.target
                }));
              }
            }
            break;

          case 'language_detected':
            // Broadcast language detection to all clients
            wss.clients.forEach((client) => {
              if (client.readyState === WebSocket.OPEN) {
                client.send(JSON.stringify({
                  type: 'language_detected',
                  language: data.language,
                  confidence: data.confidence
                }));
              }
            });
            break;
        }
      } catch (error) {
        console.error('WebSocket message error:', error);
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'error',
            message: 'Failed to process message'
          }));
        }
      }
    });

    ws.on('close', () => {
      console.log('Client disconnected from WebSocket');
    });

    // Send welcome message
    ws.send(JSON.stringify({
      type: 'connected',
      message: 'WebSocket connection established'
    }));
  });

  return httpServer;
}
