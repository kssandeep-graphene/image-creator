import { BlobServiceClient, ContainerClient, BlockBlobClient } from '@azure/storage-blob';
import { v4 as uuidv4 } from 'uuid';

export class AzureStorageService {
  private blobServiceClient: BlobServiceClient;
  private containerName: string;
  private cdnEndpoint?: string;

  constructor(
    connectionString: string,
    containerName: string,
    cdnEndpoint?: string
  ) {
    this.blobServiceClient = BlobServiceClient.fromConnectionString(connectionString);
    this.containerName = containerName;
    this.cdnEndpoint = cdnEndpoint;
  }

  private getContainerClient(): ContainerClient {
    return this.blobServiceClient.getContainerClient(this.containerName);
  }

  async uploadImage(
    imageBuffer: Buffer,
    originalName: string,
    mimeType: string,
    projectId?: string
  ): Promise<{
    url: string;
    cdnUrl?: string;
    filename: string;
  }> {
    const fileExtension = originalName.split('.').pop() || 'jpg';
    const filename = `${projectId ? `${projectId}/` : ''}${uuidv4()}.${fileExtension}`;
    
    const containerClient = this.getContainerClient();
    const blockBlobClient = containerClient.getBlockBlobClient(filename);

    await blockBlobClient.uploadData(imageBuffer, {
      blobHTTPHeaders: {
        blobContentType: mimeType,
      },
      metadata: {
        originalName,
        projectId: projectId || '',
        uploadedAt: new Date().toISOString(),
      }
    });

    const url = blockBlobClient.url;
    const cdnUrl = this.cdnEndpoint 
      ? `${this.cdnEndpoint}/${this.containerName}/${filename}`
      : undefined;

    return {
      url,
      cdnUrl,
      filename,
    };
  }

  async uploadThumbnail(
    thumbnailBuffer: Buffer,
    originalFilename: string,
    mimeType: string = 'image/jpeg'
  ): Promise<{
    url: string;
    cdnUrl?: string;
    filename: string;
  }> {
    const baseFilename = originalFilename.split('.')[0];
    const filename = `${baseFilename}_thumb.jpg`;
    
    const containerClient = this.getContainerClient();
    const blockBlobClient = containerClient.getBlockBlobClient(filename);

    await blockBlobClient.uploadData(thumbnailBuffer, {
      blobHTTPHeaders: {
        blobContentType: mimeType,
      },
      metadata: {
        type: 'thumbnail',
        originalFilename,
        uploadedAt: new Date().toISOString(),
      }
    });

    const url = blockBlobClient.url;
    const cdnUrl = this.cdnEndpoint 
      ? `${this.cdnEndpoint}/${this.containerName}/${filename}`
      : undefined;

    return {
      url,
      cdnUrl,
      filename,
    };
  }

  async deleteImage(filename: string): Promise<void> {
    const containerClient = this.getContainerClient();
    const blockBlobClient = containerClient.getBlockBlobClient(filename);
    
    await blockBlobClient.delete();
  }

  async getImageUrl(filename: string): Promise<string> {
    const containerClient = this.getContainerClient();
    const blockBlobClient = containerClient.getBlockBlobClient(filename);
    
    return blockBlobClient.url;
  }

  getCdnUrl(filename: string): string | undefined {
    return this.cdnEndpoint 
      ? `${this.cdnEndpoint}/${this.containerName}/${filename}`
      : undefined;
  }
}

export const azureStorage = new AzureStorageService(
  process.env.AZURE_STORAGE_CONNECTION_STRING!,
  process.env.AZURE_STORAGE_CONTAINER_NAME!,
  process.env.AZURE_CDN_ENDPOINT
);
