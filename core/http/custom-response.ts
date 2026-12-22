import { type ServerResponse } from "node:http";

export interface CustomResponse extends ServerResponse {
  status: (code: number) => CustomResponse;
  json: (value: any) => void;
  setCoookie: (cookie: string) => void;
};

export function customResponse(response: ServerResponse) {
  const res = response as CustomResponse;

  res.status = (code) => {
    res.statusCode = code;
    return res;
  };

  res.json = (value) => {
    try {
      const body = JSON.stringify(value);
      res.setHeader("Content-Type", "application/json");
      res.end(body);
    } catch {
      res.status(500).end(JSON.stringify({ error: "error" }));
    }
  };

  res.setCoookie = (cookie) => {
    const current = res.getHeader('Set-Cookie');

    if (current === undefined) {
      res.setHeader('Set-Cookie', [cookie]);
    } else if (Array.isArray(current)) {
      current.push(cookie);

      res.setHeader('Set-Cookie', current);
    } else {
      res.setHeader('Set-Cookie', [current.toString(), cookie]);
    };
  }; 

  return res;
}
