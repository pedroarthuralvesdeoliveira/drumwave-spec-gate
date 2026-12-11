import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { PrismaClient } from '@prisma/client';
import { AppModule } from '../../api/src/app.module';
import { configureApp } from '../../api/src/bootstrap';
import { clearLogs, logSink } from '../../api/src/logging/app-logger';
import type { HttpStep } from './types';

export const ACTORS = {
  ana: {
    id: '11111111-1111-4111-8111-111111111111',
    apiKey: 'subj-ana-key',
    name: 'Ana Teste',
    email: 'ana.teste@example.test',
  },
  bruno: {
    id: '22222222-2222-4222-8222-222222222222',
    apiKey: 'subj-bruno-key',
    name: 'Bruno Teste',
    email: 'bruno.teste@example.test',
  },
  mercado: {
    id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
    apiKey: 'comp-mercado-key',
    name: 'Mercado Exemplo',
    cnpj: '00.000.000/0001-91',
  },
  banco: {
    id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
    apiKey: 'comp-banco-key',
    name: 'Banco Exemplo',
    cnpj: '00.000.000/0002-72',
  },
} as const;

export interface HttpCall {
  method: string;
  path: string;
  /** Rota do contrato (ex.: /v1/data-requests/{id}/acceptance), para conferir se a resposta está declarada. */
  route?: string;
  token?: string;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface HttpResult {
  status: number;
  body: any;
  step: HttpStep;
}

/** Sobe a API entregue, zera o banco e conversa com ela por HTTP, como um cliente faria. */
export class Harness {
  private app!: INestApplication;
  readonly db = new PrismaClient();
  baseUrl = '';

  async boot(): Promise<void> {
    process.env.LOG_SILENT = '1';
    this.app = await NestFactory.create(AppModule, { logger: false, abortOnError: false });
    configureApp(this.app);
    await this.app.listen(0, '127.0.0.1');
    const address = this.app.getHttpServer().address();
    this.baseUrl = `http://127.0.0.1:${address.port}`;
  }

  async close(): Promise<void> {
    await this.app?.close();
    await this.db.$disconnect();
  }

  async reset(): Promise<void> {
    await this.db.$executeRawUnsafe(
      'TRUNCATE TABLE audit_events, certificates, data_requests, subjects, companies RESTART IDENTITY CASCADE',
    );
    await this.db.subject.createMany({
      data: [
        { id: ACTORS.ana.id, name: ACTORS.ana.name, email: ACTORS.ana.email, apiKey: ACTORS.ana.apiKey },
        { id: ACTORS.bruno.id, name: ACTORS.bruno.name, email: ACTORS.bruno.email, apiKey: ACTORS.bruno.apiKey },
      ],
    });
    await this.db.company.createMany({
      data: [
        { id: ACTORS.mercado.id, name: ACTORS.mercado.name, cnpj: ACTORS.mercado.cnpj, apiKey: ACTORS.mercado.apiKey },
        { id: ACTORS.banco.id, name: ACTORS.banco.name, cnpj: ACTORS.banco.cnpj, apiKey: ACTORS.banco.apiKey },
      ],
    });
    clearLogs();
  }

  logs(): string[] {
    return [...logSink];
  }

  async http(call: HttpCall): Promise<HttpResult> {
    const headers: Record<string, string> = { ...(call.headers ?? {}) };
    if (call.token) headers.Authorization = `Bearer ${call.token}`;
    if (call.body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await fetch(`${this.baseUrl}${call.path}`, {
      method: call.method,
      headers,
      body: call.body === undefined ? undefined : JSON.stringify(call.body),
    });
    const text = await res.text();
    let body: unknown = text;
    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      /* resposta não JSON: mantém o texto */
    }
    const step: HttpStep = {
      label: `${call.method} ${call.path}`,
      request: { method: call.method, path: call.path, route: call.route, headers, body: call.body },
      response: { status: res.status, body },
    };
    return { status: res.status, body, step };
  }
}
