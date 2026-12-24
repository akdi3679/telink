import { registerAs } from '@nestjs/config';

export interface AppConfig {
  nodeEnv: 'development' | 'staging' | 'production' | 'test';
  appName: string;
  appPort: number;
  appUrl: string;
  appCorsOrigins: string[];
}

export interface DatabaseConfig {
  url: string;
}

export interface RedisConfig {
  url?: string;
  host: string;
  port: number;
  password?: string;
  db: number;
}

export interface RootConfig {
  app: AppConfig;
  database: DatabaseConfig;
  redis: RedisConfig;
}

const opt = (name: string): string | undefined => {
  const v = process.env[name];
  return v && v.length > 0 ? v : undefined;
};

const csv = (name: string): string[] => {
  const v = opt(name);
  return v ? v.split(',').map((s) => s.trim()).filter(Boolean) : [];
};

const REQUIRED_IN_PROD = [
  'JWT_SECRET',
  'SIGNING_KEY_MASTER',
  'MEDICAL_MASTER_KEY',
];

if (process.env.NODE_ENV === 'production') {
  const missing = REQUIRED_IN_PROD.filter((k) => !process.env[k]);
  if (missing.length) {
    throw new Error(`Missing required secrets: ${missing.join(', ')}`);
  }
  if ((process.env.JWT_SECRET ?? '').length < 32) {
    throw new Error('JWT_SECRET must be at least 32 characters');
  }
}

export const rootConfig = registerAs('root', (): RootConfig => ({
  app: {
    nodeEnv: (process.env.NODE_ENV as AppConfig['nodeEnv']) ?? 'development',
    appName: process.env.APP_NAME ?? 'telink-api',
    appPort: parseInt(process.env.APP_PORT ?? '3000', 10),
    appUrl: process.env.APP_URL ?? 'http://localhost:3000',
    appCorsOrigins: csv('APP_CORS_ORIGINS'),
  },
  database: {
    url:
      process.env.DATABASE_URL ??
      'postgresql://telink:telink@localhost:5432/telink',
  },
  redis: {
    url: opt('REDIS_URL'),
    host: process.env.REDIS_HOST ?? 'localhost',
    port: parseInt(process.env.REDIS_PORT ?? '6379', 10),
    password: opt('REDIS_PASSWORD'),
    db: parseInt(process.env.REDIS_DB ?? '0', 10),
  },
}));