import type { ProtocolMessage } from '@repo/protocol-core';
import Database from 'better-sqlite3';
import * as path from 'path';
import * as fs from 'fs';

export type MessageDisposition = 'pending' | 'processing' | 'completed' | 'failed' | 'received';

export interface StoredMessage {
  id: string;
  message: ProtocolMessage;
  disposition: MessageDisposition;
  error?: string;
  receivedAt: string;
  processedAt?: string;
  attempts: number;
  decryptedContent?: any;
}

interface DbRow {
  id: number;
  messageId: string;
  messageData: string;
  disposition: MessageDisposition;
  error?: string;
  receivedAt: string;
  processedAt?: string;
  attempts: number;
  decryptedContent?: string;
}

/**
 * Message Store - Stores all received messages with their disposition and errors
 * Uses SQLite for persistence (easily upgradeable to PostgreSQL)
 */
export class MessageStore {
  private db: Database.Database;

  constructor(storageDir: string = './data') {
    // Ensure directory exists
    if (!fs.existsSync(storageDir)) {
      fs.mkdirSync(storageDir, { recursive: true });
    }

    const dbPath = path.join(storageDir, 'messages.db');
    this.db = new Database(dbPath);
    this.initializeDatabase();
  }

  private initializeDatabase(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS messages (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        messageId TEXT NOT NULL UNIQUE,
        messageData TEXT NOT NULL,
        disposition TEXT NOT NULL DEFAULT 'received',
        error TEXT,
        receivedAt TEXT NOT NULL,
        processedAt TEXT,
        attempts INTEGER DEFAULT 0,
        decryptedContent TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_messageId ON messages(messageId);
      CREATE INDEX IF NOT EXISTS idx_disposition ON messages(disposition);
      CREATE INDEX IF NOT EXISTS idx_receivedAt ON messages(receivedAt);
    `);
  }

  /**
   * Store a message
   */
  storeMessage(message: ProtocolMessage, disposition: MessageDisposition = 'received', error?: string, decryptedContent?: any): StoredMessage {
    const receivedAt = new Date().toISOString();
    
    // Check if message already exists
    const existing = this.db.prepare('SELECT * FROM messages WHERE messageId = ?').get(message.id) as DbRow | undefined;

    if (existing) {
      // Update existing message
      const stmt = this.db.prepare(`
        UPDATE messages 
        SET disposition = ?, error = ?, processedAt = ?, attempts = attempts + 1, updatedAt = CURRENT_TIMESTAMP
        WHERE messageId = ?
      `);
      
      stmt.run(disposition, error || null, new Date().toISOString(), message.id);

      return {
        id: message.id,
        message,
        disposition,
        error,
        receivedAt: existing.receivedAt,
        processedAt: new Date().toISOString(),
        attempts: existing.attempts + 1
      };
    } else {
      // Insert new message
      const stmt = this.db.prepare(`
        INSERT INTO messages (messageId, messageData, disposition, error, receivedAt, attempts, decryptedContent)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `);

      stmt.run(
        message.id,
        JSON.stringify(message),
        disposition,
        error || null,
        receivedAt,
        0,
        decryptedContent ? JSON.stringify(decryptedContent) : null
      );

      return {
        id: message.id,
        message,
        disposition,
        error,
        receivedAt,
        attempts: 0,
        decryptedContent
      };
    }
  }

  /**
   * Update message disposition
   */
  updateDisposition(messageId: string, disposition: MessageDisposition, error?: string, decryptedContent?: any): boolean {
    const existing = this.db.prepare('SELECT * FROM messages WHERE messageId = ?').get(messageId) as DbRow | undefined;
    
    if (!existing) {
      return false;
    }

    const stmt = this.db.prepare(`
      UPDATE messages 
      SET disposition = ?, error = ?, processedAt = ?, decryptedContent = ?, attempts = attempts + 1, updatedAt = CURRENT_TIMESTAMP
      WHERE messageId = ?
    `);

    stmt.run(disposition, error || null, new Date().toISOString(), decryptedContent ? JSON.stringify(decryptedContent) : existing.decryptedContent, messageId);
    return true;
  }

  /**
   * Get message by ID
   */
  getMessage(messageId: string): StoredMessage | undefined {
    const row = this.db.prepare('SELECT * FROM messages WHERE messageId = ?').get(messageId) as DbRow | undefined;
    return row ? this.rowToStoredMessage(row) : undefined;
  }

  /**
   * Get all messages
   */
  getAllMessages(): StoredMessage[] {
    const rows = this.db.prepare('SELECT * FROM messages ORDER BY receivedAt DESC').all() as DbRow[];
    return rows.map(row => this.rowToStoredMessage(row));
  }

  /**
   * Get messages by disposition
   */
  getMessagesByDisposition(disposition: MessageDisposition): StoredMessage[] {
    const rows = this.db.prepare('SELECT * FROM messages WHERE disposition = ? ORDER BY receivedAt DESC').all(disposition) as DbRow[];
    return rows.map(row => this.rowToStoredMessage(row));
  }

  /**
   * Get messages with errors
   */
  getMessagesWithErrors(): StoredMessage[] {
    const rows = this.db.prepare('SELECT * FROM messages WHERE error IS NOT NULL ORDER BY receivedAt DESC').all() as DbRow[];
    return rows.map(row => this.rowToStoredMessage(row));
  }

  /**
   * Get statistics
   */
  getStats() {
    const total = this.db.prepare('SELECT COUNT(*) as count FROM messages').get() as { count: number };
    const received = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE disposition = ?').get('received') as { count: number };
    const pending = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE disposition = ?').get('pending') as { count: number };
    const processing = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE disposition = ?').get('processing') as { count: number };
    const completed = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE disposition = ?').get('completed') as { count: number };
    const failed = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE disposition = ?').get('failed') as { count: number };
    const withErrors = this.db.prepare('SELECT COUNT(*) as count FROM messages WHERE error IS NOT NULL').get() as { count: number };

    return {
      total: total.count,
      received: received.count,
      pending: pending.count,
      processing: processing.count,
      completed: completed.count,
      failed: failed.count,
      withErrors: withErrors.count
    };
  }

  /**
   * Clean up old messages (older than specified days)
   */
  cleanup(daysToKeep: number = 30): number {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
    const cutoffISO = cutoffDate.toISOString();

    const result = this.db.prepare(`
      DELETE FROM messages 
      WHERE receivedAt < ? 
      AND (disposition = 'completed' OR disposition = 'failed')
    `).run(cutoffISO);

    return result.changes;
  }

  /**
   * Convert database row to StoredMessage
   */
  private rowToStoredMessage(row: DbRow): StoredMessage {
    return {
      id: row.messageId,
      message: JSON.parse(row.messageData),
      disposition: row.disposition,
      error: row.error,
      receivedAt: row.receivedAt,
      processedAt: row.processedAt,
      attempts: row.attempts,
      decryptedContent: row.decryptedContent ? JSON.parse(row.decryptedContent) : undefined
    };
  }

  /**
   * Close database connection
   */
  close(): void {
    this.db.close();
  }
}
