import {
  BadRequestException,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface FaceMatch {
  subject: string;
  similarity: number;
}

const UNAVAILABLE_MSG =
  'Face recognition is unavailable right now. Please try again or use the other check-in method.';

/**
 * Thin wrapper around the CompreFace Recognition REST API.
 * CompreFace itself runs separately (e.g. on the admin laptop); this app only
 * needs COMPREFACE_URL and COMPREFACE_API_KEY.
 */
@Injectable()
export class CompreFaceClient {
  private readonly logger = new Logger(CompreFaceClient.name);

  constructor(private readonly config: ConfigService) {}

  private get baseUrl(): string {
    return (this.config.get<string>('COMPREFACE_URL') || '').replace(/\/+$/, '');
  }

  private get apiKey(): string {
    return this.config.get<string>('COMPREFACE_API_KEY') || '';
  }

  get enabled(): boolean {
    return Boolean(this.baseUrl && this.apiKey);
  }

  get threshold(): number {
    const t = parseFloat(this.config.get<string>('FACE_MATCH_THRESHOLD') || '');
    return Number.isFinite(t) && t > 0 && t <= 1 ? t : 0.9;
  }

  /** Accepts a raw base64 string or a data URL and returns raw base64. */
  static cleanBase64(image: string): string {
    const idx = image.indexOf('base64,');
    return (idx >= 0 ? image.slice(idx + 7) : image).trim();
  }

  private async request(
    method: 'POST' | 'DELETE',
    path: string,
    body?: unknown,
  ): Promise<any> {
    if (!this.enabled) {
      throw new ServiceUnavailableException(
        'Face recognition is not configured on this server.',
      );
    }

    let res: Response;
    try {
      res = await fetch(`${this.baseUrl}${path}`, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': this.apiKey,
        },
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
      });
    } catch (err) {
      this.logger.error(`CompreFace unreachable: ${(err as Error).message}`);
      throw new ServiceUnavailableException(UNAVAILABLE_MSG);
    }

    const data = await res.json().catch(() => ({}));

    // Deleting a subject that doesn't exist in CompreFace is not an error
    if (method === 'DELETE' && res.status === 404) return data;

    if (!res.ok) {
      const message: string = data?.message || '';
      // CompreFace code 28 = no face found in the image
      if (data?.code === 28 || /no face/i.test(message)) {
        throw new BadRequestException(
          'No face was detected in the photo. Please retake it with your face clearly visible.',
        );
      }
      this.logger.error(
        `CompreFace ${method} ${path} -> ${res.status}: ${message}`,
      );
      if (res.status === 401 || res.status === 403) {
        throw new ServiceUnavailableException(
          'Face recognition is misconfigured (invalid API key).',
        );
      }
      throw new ServiceUnavailableException(UNAVAILABLE_MSG);
    }

    return data;
  }

  /** Adds a face example for a subject (the subject is auto-created). */
  async addFace(subject: string, imageBase64: string): Promise<void> {
    await this.request(
      'POST',
      `/api/v1/recognition/faces?subject=${encodeURIComponent(subject)}`,
      { file: CompreFaceClient.cleanBase64(imageBase64) },
    );
  }

  /** Deletes a subject and all of its stored faces. Missing subject is fine. */
  async deleteSubject(subject: string): Promise<void> {
    await this.request(
      'DELETE',
      `/api/v1/recognition/subjects/${encodeURIComponent(subject)}`,
    );
  }

  /** Returns the best matching subject for the largest face, or null. */
  async recognize(imageBase64: string): Promise<FaceMatch | null> {
    const data = await this.request(
      'POST',
      '/api/v1/recognition/recognize?limit=1&prediction_count=1',
      { file: CompreFaceClient.cleanBase64(imageBase64) },
    );

    const faces: any[] = Array.isArray(data?.result) ? data.result : [];
    if (faces.length === 0) return null;

    // Use the biggest detected face (the person standing at the kiosk)
    const area = (f: any) =>
      Math.max(0, (f.box?.x_max ?? 0) - (f.box?.x_min ?? 0)) *
      Math.max(0, (f.box?.y_max ?? 0) - (f.box?.y_min ?? 0));
    const best = faces.sort((a, b) => area(b) - area(a))[0];

    const top = Array.isArray(best?.subjects) ? best.subjects[0] : null;
    if (!top || typeof top.subject !== 'string') return null;

    return { subject: top.subject, similarity: Number(top.similarity) || 0 };
  }
}
