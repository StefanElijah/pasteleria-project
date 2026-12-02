import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import nodemailer, { type Transporter } from 'nodemailer';

export class EmailConfigurationError extends Error {
  readonly permanent = true;

  constructor(message: string) {
    super(message);
    this.name = 'EmailConfigurationError';
  }
}

export class EmailSendError extends Error {
  readonly permanent: boolean;

  constructor(message: string, permanent: boolean) {
    super(message);
    this.name = 'EmailSendError';
    this.permanent = permanent;
  }
}

export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  messageId?: string;
}

@Injectable()
export class EmailService implements OnModuleInit {
  private readonly logger = new Logger(EmailService.name);
  private transporter?: Transporter;
  private readonly from: string;

  constructor(private readonly config: ConfigService) {
    this.from =
      this.config.get<string>('SMTP_FROM') ||
      this.config.get<string>('SMTP_USER') ||
      '';
  }

  get isConfigured(): boolean {
    return Boolean(this.config.get<string>('SMTP_HOST') && this.from);
  }

  async onModuleInit(): Promise<void> {
    if (!this.isConfigured) {
      this.logger.warn(
        'SMTP no configurado. Los correos quedarán como FALLIDOS y podrán reintentarse desde el panel admin.',
      );
      return;
    }

    const host = this.config.get<string>('SMTP_HOST')!;
    const port = Number(this.config.get<string>('SMTP_PORT', '587'));
    const secure =
      this.config.get<string>('SMTP_SECURE') === 'true' || port === 465;
    const user = this.config.get<string>('SMTP_USER');
    const pass = this.config.get<string>('SMTP_PASS');

    this.transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      pool: true,
      maxConnections: Number(this.config.get('SMTP_MAX_CONNECTIONS', 3)),
      maxMessages: Number(this.config.get('SMTP_MAX_MESSAGES', 100)),
      rateDelta: Number(this.config.get('SMTP_RATE_DELTA_MS', 1000)),
      rateLimit: Number(this.config.get('SMTP_RATE_LIMIT', 5)),
      connectionTimeout: Number(
        this.config.get('SMTP_CONNECTION_TIMEOUT_MS', 10_000),
      ),
      greetingTimeout: Number(
        this.config.get('SMTP_GREETING_TIMEOUT_MS', 10_000),
      ),
      socketTimeout: Number(this.config.get('SMTP_SOCKET_TIMEOUT_MS', 20_000)),
      auth: user && pass ? { user, pass } : undefined,
    } as any);

    try {
      await this.transporter.verify();
      this.logger.log(`SMTP verificado (${host}:${port})`);
    } catch (error: any) {
      this.logger.warn(
        `SMTP configurado pero no verificable al iniciar: ${error?.message || error}`,
      );
    }
  }

  async send(input: SendEmailInput): Promise<string> {
    if (!this.transporter) {
      throw new EmailConfigurationError(
        'SMTP no está configurado. Define SMTP_HOST y SMTP_FROM.',
      );
    }

    try {
      const info = await this.transporter.sendMail({
        from: this.from,
        to: input.to,
        subject: input.subject,
        html: input.html,
        text: input.text,
        replyTo: input.replyTo,
        messageId: input.messageId,
      });

      return info.messageId || '';
    } catch (error: any) {
      const permanent = !this.isTransient(error);
      throw new EmailSendError(
        error?.message || 'Error desconocido enviando correo',
        permanent,
      );
    }
  }

  isTransient(error: any): boolean {
    const code = String(error?.code || '');
    if (
      [
        'ECONNECTION',
        'ETIMEDOUT',
        'ESOCKET',
        'EDNS',
        'ECONNRESET',
        'EPIPE',
        'EAI_AGAIN',
      ].includes(code)
    ) {
      return true;
    }

    const responseCode = Number(error?.responseCode || 0);
    if (responseCode >= 400 && responseCode < 500) return true;
    if (responseCode >= 500) return false;

    return true;
  }
}
