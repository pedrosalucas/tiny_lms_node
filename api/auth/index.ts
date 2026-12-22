import { Api } from '../../core/utils/abstract.ts';
import { RouteError } from '../../core/utils/route-error.ts';
import { AuthQuery, type UserData } from './query.ts';
import { authTables } from './tables.ts';
import { SessionService } from './services/session.ts';

export class AuthApi extends Api {
  query = new AuthQuery(this.db);
  session = new SessionService(this.core);
  
  handlers = {
    postUser: (req, res) => {
      const { name, username, email, password } = req.body;
      const passwordHash = password;
      const writeResult = this.query.insertUser(
        { name, username, email, role: 'user', passwordHash }
      );

      if(writeResult.changes === 0) throw new RouteError(400, 'Erro ao criar Usuário');

      res.status(201).json({title: 'Usuário Criado.'});
    },
    postLogin: async (req, res) => {
      const { email, password } = req.body;

      const user = this.db.query(/*sql*/`
        SELECT "id", "password_hash" AS 'passwordHash' FROM "users" WHERE "email" = ?
      `).get(email) as Pick<UserData, 'id' | 'passwordHash'> | undefined ;

      if(!user || password !== user.passwordHash) throw new RouteError(404, "Email ou Senha incorretos");

      const { cookie } = await this.session.create(
        user.id, req.userIp, req.headers['user-agent'] ?? ''
      );

      res.setCoookie(cookie);
      res.status(200).json('Teste');
    },
  } satisfies Api['handlers'];

  tables(): void {
    this.db.exec(authTables);
  };

  routes(): void {
    this.router.post('/auth/user', this.handlers.postUser);
    this.router.post('/auth/login', this.handlers.postLogin);
  };
};
