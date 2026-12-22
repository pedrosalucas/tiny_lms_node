import { type IncomingMessage } from 'node:http';
import { type CustomRequest } from './http/custom-request.ts';
import { type CustomResponse } from './http/custom-response.ts';

export type Middleware = (req: CustomRequest, res: CustomResponse) => Promise<void> | void;
export type HandlerType = (req: CustomRequest, res: CustomResponse) => Promise<void> | void;
type RouteEntry = {
  handler: HandlerType;
  middleware: Middleware[];
};

type RoutesType = Record<string, Record<string, RouteEntry>>;

export class Router {
  routes: RoutesType = {
    GET: {},
    POST: {},
    PUT: {},
    DELETE: {},
    HEAD: {}
  };
  middlewares: Middleware[] = [];

  get(
    route: string,
    handler: HandlerType,
    middleware: Middleware[] = []
  ) {
    return this.routes['GET'][route] = { handler, middleware };
  };

  post(
    route: string,
    handler: HandlerType,
    middleware: Middleware[] = []
  ) {
    return this.routes['POST'][route] = { handler, middleware };
  };

  put(
    route: string,
    handler: HandlerType,
    middleware: Middleware[] = []
  ) {
    return this.routes['PUT'][route] = { handler, middleware };
  };

  delete(
    route: string,
    handler: HandlerType,
    middleware: Middleware[] = []
  ) {
    return this.routes['DELETE'][route] = { handler, middleware };
  };

  head(
    route: string,
    handler: HandlerType,
    middleware: Middleware[] = []
  ) {
    return this.routes['HEAD'][route] = { handler, middleware };
  };

  use(middlewares: Middleware[]) {
    this.middlewares.push(...middlewares);
  };

  private isValidMethod(method: IncomingMessage['method']): method is keyof RoutesType {
    return typeof method === 'string' && Object.hasOwn(this.routes, method);
  }

  find(method: IncomingMessage['method'], pathname: string) {
    if (!this.isValidMethod(method)) return null;
    
    const routesByMethod = this.routes[method];
    if(!routesByMethod) return;

    const matchedRoute = routesByMethod[pathname];
    if(matchedRoute) return { route: matchedRoute, params: {} };

    const reqParts = pathname.split('/').filter(Boolean);
    for(const route of Object.keys(routesByMethod)) {
      if(!route.includes(':')) continue;

      const routeParts = route.split('/').filter(Boolean);
      if(reqParts.length !== routeParts.length) continue;
      if(reqParts[0] !== routeParts[0]) continue;

      const params: Record<string, string> = {};
      let ok = true;
      for(let i = 0; i < reqParts.length; i++) {
        const segment = routeParts[i];
        const value = reqParts[i];

        if(segment.startsWith(':')) {
          params[segment.slice(1)] = value;
        } else if(segment !== value) {
          ok = false;
          break;
        };
      };

      if(ok) {
        return{ route: routesByMethod[route], params };
      };
    };

    return null;
  };
};
