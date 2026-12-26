import { type StatementResultingChanges } from "node:sqlite";
import { Query } from "../../core/utils/abstract.ts";

export type UserRole = 'user' | 'editor' | 'admin';

export type UserData = {
  id: number;
  name: string;
  username: string;
  email: string;
  role: UserRole;
  password_hash: string;
  created: string;
  updated: string;
};

type UserCreate = Omit<UserData, 'id' | 'created' | 'updated'>;

export type SessionData = {
  sid_hash: Buffer;
  user_id: number;
  expires: number;
  ip: string;
  user_agent: string;
  created: string;
  revoked: number;
};

type SessionCreate = Omit<SessionData, | 'created' | 'revoked' | 'expires'> & {
  expiresMs: number;
}

export class AuthQuery extends Query {
  insertUser({name, username, email, role, password_hash}: UserCreate) {
    return this.db.query(/*sql*/`
      INSERT OR IGNORE INTO "users"
      ("name", "username", "email", "role", "password_hash")
      VALUES (?, ?, ?, ?, ?)
    `).run(name, username, email, role, password_hash);
  };

  insertSession(
    { sid_hash, user_id, expiresMs, ip, user_agent }: SessionCreate
  ) {
    return this.db.query(/*sql*/`
      INSERT OR IGNORE INTO "sessions"
      ("sid_hash", "user_id", "ip", "user_agent", "expires")
      VALUES (
        ?, ?, ?, ?, ?
      )
    `).run(sid_hash, user_id, ip, user_agent, Math.floor(expiresMs/1000));
  };

  selectSession(sidHash: Buffer) {
    return this.db.query(/*sql*/`
      SELECT "s".*, "s"."expires" * 1000 AS 'expiresMs'
      FROM "sessions" AS 's'
      WHERE "sid_hash" = ?
    `).get(sidHash) as (SessionData & { expires_ms: number }) | undefined;
  };

  revokeSession(key: 'sid_hash' | 'user_id', sidHash: Buffer): StatementResultingChanges {
    return this.db.query(/*sql*/`
      UPDATE "sessions" SET "revoked" = 1 WHERE ${key} = ?
    `).run(sidHash);
  };

  updateSessionExpires(sidHash: Buffer, expiresMs: number): StatementResultingChanges {
    return this.db.query(/*sql*/`
      UPDATE "sessions" SET "expires" = ? WHERE "sid_hash"= ?
    `).run(Math.floor(expiresMs/1000), sidHash);
  };

  selectUserRole(userId: number) {
    return this.db.query(/*sql*/`
      SELECT "role" FROM "users" WHERE "id" = ?
    `).get(userId) as { role: UserRole} | undefined;
  };

  selectUserById(userId: number) {
    return this.db.query(/*sql*/`
      SELECT * FROM "users" WHERE "id" = ?
    `).get(userId);
  };
};
