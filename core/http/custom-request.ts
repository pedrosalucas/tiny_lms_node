import { type IncomingMessage } from 'node:http';
import { parseCookies } from '../utils/parse-cookies.ts';
import { type UserRole } from '../../api/auth/query.ts'

export interface CustomRequest extends IncomingMessage {
  pathname: string;
  query: URLSearchParams;
  body: Record<string, any>;
  params: Record<string, string>;
  userIp: string; 
  cookies: Record<string, string | undefined>;
  session: {
    userId: number; role: UserRole; expiresMs: number
  } | null;
};

export async function customRequest(request: IncomingMessage) {
  // URL Parsing
  const url = new URL(request.url || '', 'http://localhost');
  const req = request as CustomRequest;
  req.pathname = url.pathname;
  req.query = url.searchParams;
  // Body Parsing
  req.body = {};
  // Params Parsing
  req.params = {};
  // IP Parsing
  req.userIp = req.socket.remoteAddress || '127.0.0.1';
  // Cookies Parsing
  req.cookies = parseCookies(req.headers.cookie);
  // Session Pariong
  req.session = null;

  return req;
};
