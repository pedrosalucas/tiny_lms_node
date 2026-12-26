import { type Middleware } from '../router.ts';

export const logger: Middleware = (req, res) => {
  console.log(`${req.method} ${req.pathname}`);
  // console.log(`Query: ${req.query} / Body: ${req.body} / Cookie: ${req.cookies}`);
};
