import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module.js";
import { loadConfig } from "./config.js";

// Development convenience: load apps/server/.env if present.
try {
  process.loadEnvFile(".env");
} catch {
  // No .env file: rely on the real environment.
}

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix("v1");
  app.enableShutdownHooks();
  const { port, webOrigin } = loadConfig();
  app.enableCors({ origin: webOrigin, credentials: true });
  await app.listen(port);
  console.log(`CIVIC API listening on http://localhost:${port}/v1`);
}

void bootstrap();
