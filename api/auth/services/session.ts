import { CoreProvider } from "../../../core/utils/abstract.ts";
import { AuthQuery } from "../query.ts";
import { randomBytesAsync, sha256 } from "../utils.ts";

const ttlSec = 60 * 60 * 24 * 15;

export class SessionService extends CoreProvider {
  query = new AuthQuery(this.db);

  async create(userId: number, ip: string, userAgent: string) {
    const sid = (await randomBytesAsync(32)).toString('base64url');
    const sidHash = sha256(sid);
    const expiresMs = Date.now() + 60 * 60 * 24 * 15 * 1000;

    this.query.insertSession({
      userId, ip, userAgent, sidHash, expiresMs
    });

    const cookie = `__Secure-sid=${sid}; Path=/; Max-Age=${ttlSec} HttpOnly; Secure; SameSite=Lax`;
    return { cookie };
  };

  async validate(sid: string) {
    const dateNow = Date.now();
    const sidHash = sha256(sid);
    // const session = this.query.selectSession
  };
};