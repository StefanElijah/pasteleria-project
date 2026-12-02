import { Injectable } from '@nestjs/common';
import { readFileSync } from 'fs';
import Handlebars from 'handlebars';
import { join } from 'path';

export interface RenderedEmail {
  html: string;
  text: string;
}

@Injectable()
export class EmailRenderer {
  private readonly cache = new Map<string, HandlebarsTemplateDelegate>();

  render(template: string, data: Record<string, any>): RenderedEmail {
    const compiled = this.getTemplate(template);
    const content = compiled(data);

    return {
      html: this.layout(content, data),
      text: this.toPlainText(content, data),
    };
  }

  private getTemplate(name: string): HandlebarsTemplateDelegate {
    const cached = this.cache.get(name);
    if (cached) return cached;

    const file = join(__dirname, 'templates', `${name}.hbs`);
    const source = readFileSync(file, 'utf8');
    const compiled = Handlebars.compile(source, { noEscape: false });
    this.cache.set(name, compiled);
    return compiled;
  }

  private layout(content: string, data: Record<string, any>): string {
    const frontendUrl = data.frontendUrl || 'http://localhost:3000';

    return `<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${this.escape(data.titulo || 'Pastelería Mil Sabores')}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <div style="max-width:620px;margin:0 auto;padding:24px 12px;">
      <div style="text-align:center;padding:6px 0 18px;">
        <a href="${this.escape(frontendUrl)}" style="text-decoration:none;color:#9f1239;font-size:20px;font-weight:700;">Pastelería Mil Sabores</a>
      </div>
      <div style="background:#ffffff;border-radius:16px;padding:28px;border:1px solid #e4e4e7;">
        ${content}
      </div>
      <div style="text-align:center;padding:20px 8px;color:#71717a;font-size:12px;line-height:1.6;">
        <p style="margin:0;">Pastelería Mil Sabores · Chile</p>
        <p style="margin:4px 0 0;">${this.escape(data.contactoEmail || 'contacto@milsabores.cl')} · ${this.escape(data.telefono || '+56 9 1234 5678')}</p>
        <p style="margin:4px 0 0;">Este correo fue enviado automáticamente por el sistema de pedidos.</p>
      </div>
    </div>
  </body>
</html>`;
  }

  private toPlainText(content: string, data: Record<string, any>): string {
    const text = content
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/p>/gi, '\n')
      .replace(/<\/tr>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/[ \t]+/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();

    const links = [data.enlacePedido, data.enlacePago, data.enlaceAdmin]
      .filter(Boolean)
      .join('\n');

    return links ? `${text}\n\n${links}` : text;
  }

  private escape(value: unknown): string {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }
}
