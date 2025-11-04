import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Storage service for handling video file storage.
 * Defaults to local file storage, with optional S3 upload if credentials provided.
 */
class StorageService {
  private s3Client: S3Client | null = null;
  private s3Bucket: string | null = null;
  private outputDir: string;

  constructor() {
    // Initialize S3 client if credentials are provided
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID;
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY;
    const region = process.env.AWS_REGION;
    const bucket = process.env.AWS_S3_BUCKET;

    if (accessKeyId && secretAccessKey && region && bucket) {
      this.s3Client = new S3Client({
        region,
        credentials: {
          accessKeyId,
          secretAccessKey,
        },
      });
      this.s3Bucket = bucket;
      console.log('S3 storage enabled');
    } else {
      console.log('S3 storage not configured, using local storage');
    }

    // Set up local output directory
    this.outputDir = path.resolve(process.cwd(), 'output');
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }
  }

  /**
   * Save video file and return download URL.
   * Uses S3 if configured, otherwise saves locally.
   *
   * @param filePath - Path to the rendered video file
   * @param filename - Desired filename
   * @returns Promise resolving to download URL
   */
  async saveVideo(filePath: string, filename: string): Promise<string> {
    if (this.s3Client && this.s3Bucket) {
      return this.uploadToS3(filePath, filename);
    } else {
      return this.saveLocally(filePath, filename);
    }
  }

  /**
   * Upload video to S3 and return signed URL.
   *
   * @param filePath - Path to the video file
   * @param filename - S3 object key
   * @returns Promise resolving to signed download URL
   */
  private async uploadToS3(filePath: string, filename: string): Promise<string> {
    if (!this.s3Client || !this.s3Bucket) {
      throw new Error('S3 client not initialized');
    }

    const fileContent = fs.readFileSync(filePath);
    const key = `videos/${filename}`;

    // Upload to S3
    const putCommand = new PutObjectCommand({
      Bucket: this.s3Bucket,
      Key: key,
      Body: fileContent,
      ContentType: 'video/mp4',
    });

    await this.s3Client.send(putCommand);

    // Generate signed URL (valid for 7 days)
    const getCommand = new GetObjectCommand({
      Bucket: this.s3Bucket,
      Key: key,
    });

    const signedUrl = await getSignedUrl(this.s3Client, getCommand, {
      expiresIn: 604800, // 7 days
    });

    // Clean up local file
    fs.unlinkSync(filePath);

    return signedUrl;
  }

  /**
   * Save video locally and return local file URL.
   *
   * @param filePath - Path to the video file
   * @param filename - Desired filename
   * @returns Local file URL path
   */
  private async saveLocally(filePath: string, filename: string): Promise<string> {
    const destinationPath = path.join(this.outputDir, filename);

    // If file is already in output directory, just return the path
    if (filePath === destinationPath) {
      return `/output/${filename}`;
    }

    // Copy file to output directory
    fs.copyFileSync(filePath, destinationPath);

    // Clean up original file if it's different
    if (filePath !== destinationPath) {
      fs.unlinkSync(filePath);
    }

    return `/output/${filename}`;
  }

  /**
   * Get the base URL for serving local files.
   *
   * @returns Base URL string
   */
  getBaseUrl(): string {
    const port = process.env.PORT || 4000;
    return `http://localhost:${port}`;
  }
}

export const storageService = new StorageService();

