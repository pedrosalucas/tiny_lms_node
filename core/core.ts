import {
  createServer,
  type Server,
  type IncomingMessage,
  type ServerResponse
} from 'node:http';
import { Router } from './router.ts';
import { customRequest } from './http/custom-request.ts';
import { customResponse } from './http/custom-response.ts';
import { bodyJson } from './middleware/body-json.ts';
import { RouteError } from './utils/route-error.ts';
import { Database } from './database.ts';


export class Core {
  router: Router;
  server: Server;
  db: Database

  constructor() {
    this.db = new Database('./database.sqlite')
    this.router = new Router();
    this.router.use([bodyJson]);
    this.server = createServer(this.handlerServer);
  };

  handlerServer = async (request: IncomingMessage, response: ServerResponse) => {
    try {
      const req = await customRequest(request);
      const res = customResponse(response);
  
      for(const middleware of this.router.middlewares) {
        await middleware(req, res);
      };
  
      const matched = this.router.find(req.method, req.pathname);
      if(!matched) {
        res.status(404).json("Não encontrado!");
        return;
      }
  
      const { route, params } = matched;
  
      req.params = params;
  
      for(const middleware of route.middleware) {
        await middleware(req, res);
      };
  
      await route.handler(req, res);
    } catch(error) {
      console.error(error);

      if(error instanceof RouteError) {
        response.statusCode = error.status;
        response.setHeader('content-type', 'application/json');
        response.end(JSON.stringify({ status: response.statusCode, title: error.message }));
      } else {
        response.statusCode = 500;
        response.setHeader('content-type', 'application/json');
        response.end(JSON.stringify({ status: response.statusCode, title: 'Error' }));
      };
    };
  };

  init() {
    this.server.listen(3000, () => {
      console.log('Server is running on http://localhost:3000');
    });
  };
};



