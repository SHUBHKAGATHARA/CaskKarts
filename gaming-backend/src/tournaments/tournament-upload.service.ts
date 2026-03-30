import { BadRequestException, Injectable } from '@nestjs/common';
import { FirebaseService } from '../firebase/firebase.service';

const TOURNAMENTS_BUCKET_PATH = 'tournament-images';
const ALLOWED_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_SIZE_BYTES = 8 * 1024 * 1024; // 8MB

@Injectable()
export class TournamentUploadService {
  constructor(private readonly firebase: FirebaseService) {}

  async uploadImage(
    adminUserId: string,
    file: Express.Multer.File,
  ): Promise<string> {
    if (!file?.buffer) {
      throw new BadRequestException('No image uploaded');
    }
    if (file.size > MAX_SIZE_BYTES) {
      throw new BadRequestException('Image must be at most 8MB');
    }
    const mime = file.mimetype?.toLowerCase();
    if (!mime || !ALLOWED_MIMES.includes(mime)) {
      throw new BadRequestException('Image must be JPEG, PNG, or WebP');
    }

    const ext = mime.split('/')[1] || 'jpg';
    const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const path = `${TOURNAMENTS_BUCKET_PATH}/${adminUserId}/${safeName}`;

    const bucket = this.firebase.storage.bucket();
    const storageFile = bucket.file(path);
    await storageFile.save(file.buffer, {
      metadata: { contentType: mime },
    });

    const [signedUrl] = await storageFile.getSignedUrl({
      version: 'v4',
      action: 'read',
      expires: Date.now() + 365 * 24 * 60 * 60 * 1000,
    });
    return signedUrl;
  }
}

