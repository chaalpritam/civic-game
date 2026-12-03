import { Global, Module } from "@nestjs/common";
import { CONFIG, loadConfig } from "../config.js";
import { Db } from "./db.service.js";

@Global()
@Module({
  providers: [{ provide: CONFIG, useFactory: loadConfig }, Db],
  exports: [CONFIG, Db],
})
export class DbModule {}
