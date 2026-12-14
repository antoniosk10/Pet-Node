import { HttpStatus, INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Server } from 'node:http';
import request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';

type AuthBody = {
  user?: {
    email: string;
    passwordHash?: string;
  };
  accessToken: string;
  refreshToken: string;
};

function authBody(body: unknown): AuthBody {
  return body as AuthBody;
}

function httpServer(app: INestApplication): Server {
  const server: unknown = app.getHttpServer() as unknown;

  if (!(server instanceof Server)) {
    throw new Error('HTTP server is not available');
  }

  return server as Server;
}

const email = `e2e-${Date.now()}@example.com`;
const password = 'password';

let accessToken: string;
let refreshToken: string;

describe('auth', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new AllExceptionsFilter());

    prisma = app.get(PrismaService);

    await app.init();
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await app.close();
  });

  it('POST /auth/register', async () => {
    const response = await request(httpServer(app))
      .post('/auth/register')
      .send({ email, password, name: 'E2E' })
      .expect(HttpStatus.CREATED);

    const body = authBody(response.body as unknown);

    expect(body.user?.email).toBe(email);
    expect(body.user?.passwordHash).toBeUndefined();
    expect(body.accessToken).toBeDefined();
    expect(body.refreshToken).toBeDefined();
  });

  it('repeat POST /auth/register', () => {
    return request(httpServer(app))
      .post('/auth/register')
      .send({ email, password, name: 'E2E' })
      .expect(HttpStatus.CONFLICT);
  });

  it('register with extra field', () => {
    return request(httpServer(app))
      .post('/auth/register')
      .send({
        email: 'test@gmail.com',
        password,
        name: 'E2E',
        extraField: 'extra field',
      })
      .expect(HttpStatus.BAD_REQUEST);
  });

  it('login with wrong password or email', async () => {
    await request(httpServer(app))
      .post('/auth/login')
      .send({
        email: 'wrong@gmail.com',
        password,
      })
      .expect(HttpStatus.UNAUTHORIZED);
    await request(httpServer(app))
      .post('/auth/login')
      .send({
        email,
        password: 'wrong',
      })
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('successful login', async () => {
    const response = await request(httpServer(app))
      .post('/auth/login')
      .send({
        email,
        password,
      })
      .expect(HttpStatus.CREATED);

    const body = authBody(response.body as unknown);

    accessToken = body.accessToken;
    refreshToken = body.refreshToken;
  });

  it('GET /tasks without token', async () => {
    return request(httpServer(app))
      .get('/tasks')
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('GET /tasks with token', async () => {
    return request(httpServer(app))
      .get('/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(HttpStatus.OK);
  });

  it('GET /tasks with refresh token', async () => {
    return request(httpServer(app))
      .get('/tasks')
      .set('Authorization', `Bearer ${refreshToken}`)
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('GET /tasks with token (Token schema)', async () => {
    return request(httpServer(app))
      .get('/tasks')
      .set('Authorization', `Token ${accessToken}`)
      .expect(HttpStatus.UNAUTHORIZED);
  });

  it('POST /auth/refresh', async () => {
    const response = await request(httpServer(app))
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(HttpStatus.CREATED);

    const body = authBody(response.body as unknown);

    expect(body.accessToken).toBeDefined();
    expect(body.refreshToken).toBeDefined();

    await request(httpServer(app))
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(HttpStatus.UNAUTHORIZED);

    accessToken = body.accessToken;
    refreshToken = body.refreshToken;
  });

  it('POST /auth/logout', async () => {
    await request(httpServer(app))
      .post('/auth/logout')
      .send({ refreshToken })
      .expect(HttpStatus.CREATED);

    await request(httpServer(app))
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(HttpStatus.UNAUTHORIZED);

    await request(httpServer(app))
      .get('/tasks')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(HttpStatus.OK);
  });
});
