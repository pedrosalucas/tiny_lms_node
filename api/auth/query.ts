import { type SQLOutputValue, type StatementResultingChanges } from "node:sqlite";
import { Query } from "../../core/utils/abstract.ts";

type UserRole = 'user' | 'editor' | 'admin';

export type UserData = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  created: string;
  updated: string;
};

type UserCreate = Omit<UserData, 'id' | 'created' | 'updated'>;

export type SessionData = {
  sidHash: Buffer;
  userId: number;
  expiresMs: number;
  ip: string;
  userAgent: string;
  created: string;
  revoked: number;
};

type SessionCreate = Omit<SessionData, | 'created' | 'revoked'>;

export class AuthQuery extends Query {
  insertUser({name, username, email, role, passwordHash}: UserCreate) {
    return this.db.query(/*sql*/`
      INSERT OR IGNORE INTO "users"
      ("name", "username", "email", "role", "password_hash")
      VALUES (?, ?, ?, ?, ?)
    `).run(name, username, email, role, passwordHash);
  };

  insertSession(
    { sidHash, userId, expiresMs, ip, userAgent }: SessionCreate
  ) {
    return this.db.query(/*sql*/`
      INSERT OR IGNORE INTO "sessions"
      ("sid_hash", "user_id", "ip", "user_agent", "expires")
      VALUES (
        ?, ?, ?, ?, ?
      )
    `).run(sidHash, userId, ip, userAgent, Math.floor(expiresMs/1000));
  };
};