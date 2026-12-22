import type { Core } from '../core.ts';
import type { HandlerType } from '../router.ts';

export abstract class CoreProvider {
  core: Core;
  router: Core['router'];
  db: Core['db'];

  constructor(core: Core) {
    this.core = core;
    this.router = core.router;
    this.db = core.db;
  };
};

export abstract class Api extends CoreProvider {
  handlers: Record<string, HandlerType> = {};

  /** Utlize para criar as tabelas */
  tables() {};

  /** Registre as rotas da API aqui */
  routes() {};

  init() {
    this.tables();
    this.routes();
  };
};

export abstract class Query {
  db: Core['db'];

  constructor(db: Core['db']) {
    this.db =  db;
  };
};
