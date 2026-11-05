import { Injectable, OnModuleInit } from '@nestjs/common';
import {
  Registry,
  Counter,
  Histogram,
  Gauge,
  collectDefaultMetrics,
} from 'prom-client';
import { getArgon2State } from '../security/password-wrapper';

@Injectable()
export class MetricsService implements OnModuleInit {
  readonly registry: Registry;

  readonly httpRequestsTotal: Counter<'method' | 'route' | 'status'>;
  readonly httpRequestDuration: Histogram<'method' | 'route'>;
  readonly httpRequestsInFlight: Gauge;
  readonly argon2Active: Gauge;
  readonly argon2Queued: Gauge;

  constructor() {
    this.registry = new Registry();
    this.registry.setDefaultLabels({ app: 'telink-api' });

    this.httpRequestsTotal = new Counter({
      name: 'http_requests_total',
      help: 'Total HTTP requests',
      labelNames: ['method', 'route', 'status'],
      registers: [this.registry],
    });

    this.httpRequestDuration = new Histogram({
      name: 'http_request_duration_seconds',
      help: 'HTTP request duration in seconds',
      labelNames: ['method', 'route'],
      buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
      registers: [this.registry],
    });

    this.httpRequestsInFlight = new Gauge({
      name: 'http_requests_in_flight',
      help: 'Current number of HTTP requests being processed',
      registers: [this.registry],
    });

    // Gauges with collect() are computed at scrape time — no polling timer,
    // no risk of Jest holding a live handle. `this` inside collect() is the
    // Gauge instance, so `this.set(...)` is valid.
    this.argon2Active = new Gauge({
      name: 'argon2_active_operations',
      help: 'Current active argon2 hash/verify operations',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      collect(this: Gauge) {
        (this as any).set(getArgon2State().active);
      },
      registers: [this.registry],
    });

    this.argon2Queued = new Gauge({
      name: 'argon2_queued_operations',
      help: 'Current argon2 operations waiting in queue',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      collect(this: Gauge) {
        (this as any).set(getArgon2State().queued);
      },
      registers: [this.registry],
    });
  }

  onModuleInit(): void {
    collectDefaultMetrics({ register: this.registry });
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }

  get contentType(): string {
    return this.registry.contentType;
  }
}