import { INestApplication } from '@nestjs/common';
import { Server } from 'node:http';

export function httpServer(app: INestApplication): Server {
  const server: unknown = app.getHttpServer() as unknown;

  if (!(server instanceof Server)) {
    throw new Error('HTTP server is not available');
  }

  return server as Server;
}
