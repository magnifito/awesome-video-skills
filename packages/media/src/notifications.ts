import dns from 'node:dns/promises';
import net from 'node:net';
import { assertOnline } from './offline.js';

function isBlockedIp(ip: string): boolean {
  const normalized = ip.toLowerCase().replace(/^::ffff:/, '');
  if (net.isIPv4(normalized)) {
    const parts = normalized.split('.').map(Number);
    if (parts.length !== 4 || parts.some(n => Number.isNaN(n))) return true;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    return false;
  }
  if (net.isIPv6(normalized)) {
    return (
      normalized === '::' ||
      normalized === '::1' ||
      normalized.startsWith('fc') ||
      normalized.startsWith('fd') ||
      normalized.startsWith('fe8') ||
      normalized.startsWith('fe9') ||
      normalized.startsWith('fea') ||
      normalized.startsWith('feb')
    );
  }
  return false;
}

function isBlockedHostname(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) {
    return true;
  }
  return isBlockedIp(host);
}

export type PipelineEventType =
  | 'render.started'
  | 'render.completed'
  | 'validation.passed'
  | 'validation.failed'
  | 'package.approved';

export const PIPELINE_EVENTS: readonly PipelineEventType[] = [
  'render.started',
  'render.completed',
  'validation.passed',
  'validation.failed',
  'package.approved',
];

export interface NotificationPayload {
  event: PipelineEventType;
  timestamp: string;
  project_id: string;
  summary: string;
  color_hex: string;
  fields: Array<{ title: string; value: string; short?: boolean }>;
}

export class NotificationDispatcher {
  /**
   * Generates a deterministic, platform-agnostic notification payload suitable for Webhooks, Slack, or Discord.
   */
  static formatEvent(
    event: PipelineEventType,
    projectId: string,
    metadata: {
      durationSeconds?: number;
      resolution?: string;
      costUsd?: number;
      reviewer?: string;
      error?: string;
      sha256?: string;
    } = {}
  ): NotificationPayload {
    const timestamp = new Date().toISOString();
    let summary = '';
    let colorHex = '#3B82F6';
    const fields: NotificationPayload['fields'] = [
      { title: 'Project', value: projectId, short: true },
      { title: 'Event', value: event, short: true }
    ];

    if (!PIPELINE_EVENTS.includes(event)) {
      throw new Error(`Unknown pipeline event: ${String(event)}`);
    }

    switch (event) {
      case 'render.started':
        summary = `🎬 Render initiated for project "${projectId}"`;
        colorHex = '#3B82F6'; // Blue
        break;

      case 'render.completed':
        summary = `✅ Render completed successfully for project "${projectId}"`;
        colorHex = '#10B981'; // Green
        if (metadata.resolution) fields.push({ title: 'Resolution', value: metadata.resolution, short: true });
        if (metadata.durationSeconds !== undefined) fields.push({ title: 'Duration', value: `${metadata.durationSeconds}s`, short: true });
        if (metadata.sha256) fields.push({ title: 'SHA-256', value: metadata.sha256.slice(0, 16) + '...', short: true });
        break;

      case 'validation.passed':
        summary = `🔎 Automated validation PASSED for project "${projectId}"`;
        colorHex = '#10B981'; // Green
        break;

      case 'validation.failed':
        summary = `⚠️ Automated validation FAILED for project "${projectId}"`;
        colorHex = '#EF4444'; // Red
        if (metadata.error) fields.push({ title: 'Failure Reason', value: metadata.error, short: false });
        break;

      case 'package.approved':
        summary = `📦 Client delivery package signed and approved for project "${projectId}"`;
        colorHex = '#8B5CF6'; // Purple
        if (metadata.reviewer) fields.push({ title: 'Reviewer', value: metadata.reviewer, short: true });
        if (metadata.costUsd !== undefined) fields.push({ title: 'Total Cost', value: `$${metadata.costUsd.toFixed(2)} USD`, short: true });
        break;
    }

    return {
      event,
      timestamp,
      project_id: projectId,
      summary,
      color_hex: colorHex,
      fields
    };
  }

  /**
   * Delivers a payload to an HTTPS webhook. formatEvent() alone never sends anything;
   * call this to actually dispatch. Throws on non-2xx responses or non-HTTPS URLs.
   */
  static async send(payload: NotificationPayload, webhookUrl: string, timeoutMs = 10_000): Promise<{ status: number }> {
    let url: URL;
    try {
      url = new URL(webhookUrl);
    } catch {
      throw new Error(`Invalid webhook URL: ${webhookUrl}`);
    }
    if (url.protocol !== 'https:') {
      throw new Error(`Webhook URL must use https: ${url.origin}`);
    }
    if (isBlockedHostname(url.hostname)) {
      throw new Error(`Webhook URL targets a blocked private/loopback host: ${url.hostname}`);
    }
    assertOnline(`webhook to ${url.origin}`);
    const bareHost = url.hostname.replace(/^\[|\]$/g, '');
    if (!net.isIP(bareHost)) {
      const records = await dns.lookup(bareHost, { all: true }).catch(() => []);
      if (records.some(r => isBlockedIp(r.address))) {
        throw new Error(`Webhook URL resolves to a blocked private/loopback IP: ${url.hostname}`);
      }
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) {
      throw new Error(`Webhook responded with HTTP ${res.status}`);
    }
    return { status: res.status };
  }
}

