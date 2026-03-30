import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as admin from 'firebase-admin';
import { firebaseConfig } from './firebase.config';

@Injectable()
export class FirebaseService implements OnModuleInit {
  private readonly logger = new Logger(FirebaseService.name);
  private _firestore: admin.firestore.Firestore;
  private _auth: admin.auth.Auth;
  private _storage: admin.storage.Storage;
  private _messaging: admin.messaging.Messaging;

  private normalizePrivateKey(rawPrivateKey: string): string {
    return rawPrivateKey
      .trim()
      .replace(/^"|"$/g, '')
      .replace(/\\r\\n/g, '\n')
      .replace(/\\n/g, '\n');
  }

  private isPemPrivateKey(privateKey: string): boolean {
    const trimmed = privateKey.trim();
    const hasBegin =
      trimmed.startsWith('-----BEGIN PRIVATE KEY-----') ||
      trimmed.startsWith('-----BEGIN RSA PRIVATE KEY-----');
    const hasEnd =
      trimmed.endsWith('-----END PRIVATE KEY-----') ||
      trimmed.endsWith('-----END RSA PRIVATE KEY-----');

    return hasBegin && hasEnd && !trimmed.includes('YOUR_PRIVATE_KEY_HERE');
  }

  onModuleInit() {
    if (admin.apps.length === 0) {
      const projectId =
        process.env.FIREBASE_PROJECT_ID ?? firebaseConfig.projectId;
      const storageBucket =
        process.env.FIREBASE_STORAGE_BUCKET ?? firebaseConfig.storageBucket;

      // Credential resolution (priority order)
      // 1. Individual env vars (FIREBASE_CLIENT_EMAIL + FIREBASE_PRIVATE_KEY)
      // 2. Path to service account JSON file (GOOGLE_APPLICATION_CREDENTIALS)
      // 3. Application default credentials (gcloud / Cloud Run / App Engine)
      let credential: admin.credential.Credential;

      const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
      const rawPrivateKey = process.env.FIREBASE_PRIVATE_KEY;

      if (clientEmail && rawPrivateKey) {
        const privateKey = this.normalizePrivateKey(rawPrivateKey);

        if (!this.isPemPrivateKey(privateKey)) {
          this.logger.error(
            'Invalid FIREBASE_PRIVATE_KEY. Use the exact private_key value from serviceAccountKey.json (including BEGIN/END lines).',
          );
          throw new Error(
            'Invalid FIREBASE_PRIVATE_KEY format. Replace placeholder values in .env or remove FIREBASE_PRIVATE_KEY/FIREBASE_CLIENT_EMAIL to use GOOGLE_APPLICATION_CREDENTIALS.',
          );
        }

        credential = admin.credential.cert({
          projectId,
          clientEmail,
          privateKey,
        });
        this.logger.log('Firebase Admin: using env-var credentials');
      } else {
        // Fall back to application default (service account file or gcloud)
        credential = admin.credential.applicationDefault();
        this.logger.log('Firebase Admin: using application default credentials');
      }

      admin.initializeApp({
        projectId,
        storageBucket,
        credential,
      });
    }

    this._firestore = admin.firestore();
    this._auth = admin.auth();
    this._storage = admin.storage();
    this._messaging = admin.messaging();
  }

  get firestore(): admin.firestore.Firestore {
    return this._firestore;
  }

  get auth(): admin.auth.Auth {
    return this._auth;
  }

  get storage(): admin.storage.Storage {
    return this._storage;
  }

  get messaging(): admin.messaging.Messaging {
    return this._messaging;
  }

  async verifyIdToken(idToken: string): Promise<admin.auth.DecodedIdToken> {
    return this._auth.verifyIdToken(idToken);
  }
}
