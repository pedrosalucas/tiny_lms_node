import { Api } from '../../core/utils/abstract.ts';
import { RouteError } from '../../core/utils/route-error.ts';
import { AuthQuery, type UserData } from './query.ts';
import { authTables } from './tables.ts';
import { COOKIE_SID_KEY, SessionService } from './services/session.ts';
import { AuthMiddleware } from './middleware/auth.ts';

export class AuthApi extends Api {
  query = new AuthQuery(this.db);
  session = new SessionService(this.core);
  auth = new AuthMiddleware(this.core);
  
  handlers = {
    postUser: (req, res) => {
      const { name, username, email, password } = req.body;
      const passwordHash = password;
      const writeResult = this.query.insertUser(
        { name, username, email, role: 'user', password_hash: passwordHash }
      );

      if(writeResult.changes === 0) throw new RouteError(400, 'Erro ao criar Usuário');

      res.status(201).json({title: 'Usuário Criado.'});
    },
    postLogin: async (req, res) => {
      const { email, password } = req.body;

      const user = this.db.query(/*sql*/`
        SELECT "id", "password_hash" FROM "users" WHERE "email" = ?
      `).get(email) as Pick<UserData, 'id' | 'password_hash'> | undefined ;

      if(!user || password !== user.password_hash) throw new RouteError(422, "Email ou Senha incorretos");

      const { cookie } = await this.session.create(
        user.id, req.userIp, req.headers['user-agent'] ?? ''
      );

      res.setCookie(cookie);
      res.status(200).json('Teste');
    },
    getSession: (req, res) => {
      if(!req.session) throw new RouteError(401, 'não autorizado');

      const user = this.query.selectUserById(req.session.userId);

      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Vary', 'Cookie');
      res.status(200).json({ name: user?.name, email: user?.email, userRole: user?.role });
    },
    deleteSession: (req, res) => {
      const sid = req.cookies[COOKIE_SID_KEY];
      const { cookie } = this.session.invalidate(sid);

      res.setCookie(cookie);
      res.setHeader('Cache-Control', 'private, no-store');
      res.setHeader('Vary', 'Cookie');
      res.status(204).json({ title: 'logout' });
    },
  } satisfies Api['handlers'];

  tables(): void {
    this.db.exec(authTables);
  };

  routes(): void {
    this.router.post('/auth/user', this.handlers.postUser);
    this.router.post('/auth/login', this.handlers.postLogin);
    this.router.get(
      '/auth/session',
      this.handlers.getSession,
      [this.auth.guard('user')]
    );
    this.router.delete('/auth/logout', this.handlers.deleteSession);
  };
};
