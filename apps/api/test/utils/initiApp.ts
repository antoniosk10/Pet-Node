import { Test } from '@nestjs/testing';
import { AppModule } from '../../src/app.module.js';
import { ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from '../../src/common/all-exceptions.filter.js';

export const initiApp = async () => {
  const moduleFixture = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleFixture.createNestApplication();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());

  await app.init();

  return app;
};
