/** Saída de log da aplicação. O gate lê este buffer para verificar que nenhum dado pessoal foi escrito. */
export const logSink: string[] = [];

const MAX_LINES = 5000;

export function clearLogs(): void {
  logSink.length = 0;
}

export type LogLevel = 'info' | 'warn' | 'error';

export class AppLogger {
  constructor(private readonly context: string) {}

  info(event: string, data: Record<string, unknown> = {}): void {
    this.write('info', event, data);
  }

  warn(event: string, data: Record<string, unknown> = {}): void {
    this.write('warn', event, data);
  }

  error(event: string, data: Record<string, unknown> = {}): void {
    this.write('error', event, data);
  }

  private write(level: LogLevel, event: string, data: Record<string, unknown>): void {
    const line = JSON.stringify({ at: new Date().toISOString(), level, context: this.context, event, ...data });
    if (logSink.length >= MAX_LINES) logSink.shift();
    logSink.push(line);
    if (process.env.LOG_SILENT !== '1') process.stdout.write(`${line}\n`);
  }
}
