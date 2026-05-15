import { Request } from 'express';

export function getParam(req: Request, name: string): string {
  const value = req.params[name];
  if (typeof value !== 'string') {
    throw new Error(`Missing route parameter: ${name}`);
  }
  return value;
}
