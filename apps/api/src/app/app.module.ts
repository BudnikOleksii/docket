import { Module } from '@nestjs/common';

import { DatabaseModule } from '../database/database.module';
import { HealthModule } from '../modules/health/health.module';
import { EnvModule } from './env.module';

@Module({ imports: [EnvModule, DatabaseModule, HealthModule] })
export class AppModule {}
