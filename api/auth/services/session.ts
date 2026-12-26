import { CoreProvider } from "../../../core/utils/abstract.ts";
import { AuthQuery } from "../query.ts";
import { randomBytesAsync, sha256 } from "../utils.ts";

const ttlSec = 60 * 60 * 24 * 15;
const ttlSec5Days = 60 * 60 * 24 * 5;
export const COOKIE_SID_KEY = '__Secure-sid';

function sidCookie(sid: string, expires: number) {
  return `${COOKIE_SID_KEY}=${sid}; Path=/; Max-Age=${expires} HttpOnly; Secure; SameSite=Lax`;
};

export class SessionService extends CoreProvider {
  query = new AuthQuery(this.db);

  async create(userId: number, ip: string, userAgent: string) {
    const sid = (await randomBytesAsync(32)).toString('base64url');
    const sidHash = sha256(sid);
    const expiresMs = Date.now() + 60 * 60 * 24 * 15 * 1000;

    this.query.insertSession({
      user_id: userId, ip, user_agent: userAgent, sid_hash: sidHash, expiresMs
    });

    const cookie = sidCookie(sid, ttlSec) ;
    return { cookie };
  };

  validate(sid: string) {
    const dateNow = Date.now();
    const sidHash = sha256(sid);
    const session = this.query.selectSession(sidHash);

    if(!session || session.revoked === 1) {
      return { valid: false, cookie: sidCookie('', 0) };
    };

    let expiresMs = session.expires_ms;
    const roleData = this.query.selectUserRole(session.user_id);

    if(dateNow >= expiresMs || !roleData) {
      this.query.revokeSession('sid_hash', sidHash);
      return { valid: false, cookie: sidCookie('', 0) };
    };

    if(dateNow >= expiresMs - 1000 * ttlSec5Days) {
      const expiresMsUpdate = dateNow + 1000 * ttlSec;
      this.query.updateSessionExpires(sidHash, expiresMsUpdate);
      expiresMs = expiresMsUpdate;
    };

    return {
      valid: true,
      cookie: sidCookie(sid, Math.floor((expiresMs - dateNow) / 1000)),
      session: {
        userId: session.user_id,
        role: roleData.role,
        expiresMs: expiresMs
      }
    };
  };

  invalidate(sid: string | undefined) {
    const cookie = sidCookie('', 0);

    try {
      if(sid) {
        const sidHash = sha256(sid);
        this.query.revokeSession('sid_hash', sidHash);
      };
    } catch {};

    return { cookie };
  };
};
