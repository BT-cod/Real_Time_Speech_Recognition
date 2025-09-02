import { type User, type InsertUser, type SubtitleSession, type InsertSubtitleSession, type Transcript, type InsertTranscript } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createSubtitleSession(session: InsertSubtitleSession): Promise<SubtitleSession>;
  getSubtitleSession(id: string): Promise<SubtitleSession | undefined>;
  updateSubtitleSession(id: string, updates: Partial<SubtitleSession>): Promise<SubtitleSession | undefined>;
  
  createTranscript(transcript: InsertTranscript): Promise<Transcript>;
  getTranscriptsBySession(sessionId: string): Promise<Transcript[]>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private subtitleSessions: Map<string, SubtitleSession>;
  private transcripts: Map<string, Transcript>;

  constructor() {
    this.users = new Map();
    this.subtitleSessions = new Map();
    this.transcripts = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createSubtitleSession(insertSession: InsertSubtitleSession): Promise<SubtitleSession> {
    const id = randomUUID();
    const session: SubtitleSession = { 
      ...insertSession, 
      id, 
      createdAt: new Date(),
      userId: insertSession.userId || null,
      targetLanguage: insertSession.targetLanguage || null
    };
    this.subtitleSessions.set(id, session);
    return session;
  }

  async getSubtitleSession(id: string): Promise<SubtitleSession | undefined> {
    return this.subtitleSessions.get(id);
  }

  async updateSubtitleSession(id: string, updates: Partial<SubtitleSession>): Promise<SubtitleSession | undefined> {
    const session = this.subtitleSessions.get(id);
    if (!session) return undefined;
    
    const updatedSession = { ...session, ...updates };
    this.subtitleSessions.set(id, updatedSession);
    return updatedSession;
  }

  async createTranscript(insertTranscript: InsertTranscript): Promise<Transcript> {
    const id = randomUUID();
    const transcript: Transcript = { 
      ...insertTranscript, 
      id, 
      timestamp: new Date(),
      translatedText: insertTranscript.translatedText || null,
      confidence: insertTranscript.confidence || null
    };
    this.transcripts.set(id, transcript);
    return transcript;
  }

  async getTranscriptsBySession(sessionId: string): Promise<Transcript[]> {
    return Array.from(this.transcripts.values())
      .filter(transcript => transcript.sessionId === sessionId)
      .sort((a, b) => (a.timestamp?.getTime() || 0) - (b.timestamp?.getTime() || 0));
  }
}

export const storage = new MemStorage();
