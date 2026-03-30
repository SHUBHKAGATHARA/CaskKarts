import { Injectable, BadRequestException } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

const DEPOSITS_BUCKET_PATH = 'deposit-screenshots';
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

@Injectable()
export class DepositUploadService {
  constructor(private readonly firebase: FirebaseService) {}

  async uploadScreenshot(
    userId: string,
    file: Express.Multer.File,
  ): Promise<string> {
    if (!file?.buffer) {
      throw new BadRequestException('No file uploaded');
    }
    if (file.size > MAX_SIZE_BYTES) {
      throw new BadRequestException(
        `File too large. Maximum size is ${MAX_SIZE_BYTES / 1024 / 1024}MB`,
      );
    }
    const mime = file.mimetype?.toLowerCase();
    if (!mime || !ALLOWED_MIMES.includes(mime)) {
      throw new BadRequestException(
        'Invalid file type. Allowed: JPEG, PNG, WebP',
      );
    }

    const ext = mime.split('/')[1] || 'jpg';
    const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const path = `${DEPOSITS_BUCKET_PATH}/${userId}/${safeName}`;

    const bucket = this.firebase.storage.bucket();
    const storageFile = bucket.file(path);

    await storageFile.save(file.buffer, {
      metadata: { contentType: mime },
    });

    const [signedUrl] = await storageFile.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 365 * 24 * 60 * 60 * 1000, // 1 year
    });
    return signedUrl;
  }
}
