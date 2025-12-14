import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export interface FileStorageProvider {
  upload(file: Express.Multer.File, childId: number): Promise<StoredFile>;
  download(filePath: string): Promise<Buffer>;
  delete(filePath: string): Promise<void>;
  getUrl(filePath: string): string;
  getProviderName(): string;
}

export interface StoredFile {
  fileName: string;
  filePath: string;
  provider: string;
}

const UPLOADS_DIR = path.join(__dirname, "..", "..", "uploads");
const DOCUMENTS_DIR = path.join(UPLOADS_DIR, "documents");

if (!fs.existsSync(DOCUMENTS_DIR)) {
  fs.mkdirSync(DOCUMENTS_DIR, { recursive: true });
}

export class LocalFileStorageProvider implements FileStorageProvider {
  getProviderName(): string {
    return "local";
  }

  async upload(file: Express.Multer.File, childId: number): Promise<StoredFile> {
    const childDir = path.join(DOCUMENTS_DIR, `child_${childId}`);
    if (!fs.existsSync(childDir)) {
      fs.mkdirSync(childDir, { recursive: true });
    }

    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, "_");
    const fileName = sanitizedName + "-" + uniqueSuffix + ext;
    
    const filePath = path.join(childDir, fileName);
    
    if (file.path) {
      fs.copyFileSync(file.path, filePath);
      fs.unlinkSync(file.path);
    } else if (file.buffer) {
      fs.writeFileSync(filePath, file.buffer);
    }

    const relativePath = `documents/child_${childId}/${fileName}`;
    
    return {
      fileName,
      filePath: relativePath,
      provider: this.getProviderName(),
    };
  }

  async download(filePath: string): Promise<Buffer> {
    const fullPath = path.join(UPLOADS_DIR, filePath);
    if (!fs.existsSync(fullPath)) {
      throw new Error("File not found");
    }
    return fs.readFileSync(fullPath);
  }

  async delete(filePath: string): Promise<void> {
    const fullPath = path.join(UPLOADS_DIR, filePath);
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
    }
  }

  getUrl(filePath: string): string {
    return `/uploads/${filePath}`;
  }
}

export class AzureBlobStorageProvider implements FileStorageProvider {
  private containerName: string;
  private connectionString: string;
  private enabled: boolean = false;

  constructor() {
    this.connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING || "";
    this.containerName = process.env.AZURE_STORAGE_CONTAINER_NAME || "patient-documents";
    
    if (this.connectionString && process.env.AZURE_STORAGE_ENABLED === "true") {
      this.enabled = true;
      console.log("[Azure Blob Storage] Provider initialized and enabled");
    } else {
      console.log("[Azure Blob Storage] Provider initialized but disabled (waiting for configuration)");
    }
  }

  getProviderName(): string {
    return "azure";
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  async upload(file: Express.Multer.File, childId: number): Promise<StoredFile> {
    if (!this.enabled) {
      throw new Error("Azure Blob Storage is not enabled");
    }

    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    const ext = path.extname(file.originalname);
    const nameWithoutExt = path.basename(file.originalname, ext);
    const sanitizedName = nameWithoutExt.replace(/[^a-zA-Z0-9]/g, "_");
    const fileName = sanitizedName + "-" + uniqueSuffix + ext;
    
    const blobPath = `child_${childId}/${fileName}`;

    // TODO: Implement Azure Blob Storage upload when enabled
    // const blobServiceClient = BlobServiceClient.fromConnectionString(this.connectionString);
    // const containerClient = blobServiceClient.getContainerClient(this.containerName);
    // const blockBlobClient = containerClient.getBlockBlobClient(blobPath);
    // 
    // if (file.buffer) {
    //   await blockBlobClient.uploadData(file.buffer, {
    //     blobHTTPHeaders: { blobContentType: file.mimetype }
    //   });
    // } else if (file.path) {
    //   await blockBlobClient.uploadFile(file.path);
    //   fs.unlinkSync(file.path);
    // }

    return {
      fileName,
      filePath: blobPath,
      provider: this.getProviderName(),
    };
  }

  async download(filePath: string): Promise<Buffer> {
    if (!this.enabled) {
      throw new Error("Azure Blob Storage is not enabled");
    }

    // TODO: Implement Azure Blob Storage download when enabled
    // const blobServiceClient = BlobServiceClient.fromConnectionString(this.connectionString);
    // const containerClient = blobServiceClient.getContainerClient(this.containerName);
    // const blockBlobClient = containerClient.getBlockBlobClient(filePath);
    // const downloadResponse = await blockBlobClient.download(0);
    // return await streamToBuffer(downloadResponse.readableStreamBody!);
    
    throw new Error("Azure Blob Storage download not implemented yet");
  }

  async delete(filePath: string): Promise<void> {
    if (!this.enabled) {
      throw new Error("Azure Blob Storage is not enabled");
    }

    // TODO: Implement Azure Blob Storage delete when enabled
    // const blobServiceClient = BlobServiceClient.fromConnectionString(this.connectionString);
    // const containerClient = blobServiceClient.getContainerClient(this.containerName);
    // const blockBlobClient = containerClient.getBlockBlobClient(filePath);
    // await blockBlobClient.delete();
  }

  getUrl(filePath: string): string {
    if (!this.enabled) {
      return "";
    }
    
    // TODO: Return proper Azure Blob Storage URL when enabled
    // const blobServiceClient = BlobServiceClient.fromConnectionString(this.connectionString);
    // const containerClient = blobServiceClient.getContainerClient(this.containerName);
    // const blockBlobClient = containerClient.getBlockBlobClient(filePath);
    // return blockBlobClient.url;
    
    return `https://${this.containerName}.blob.core.windows.net/${filePath}`;
  }
}

class FileStorageService {
  private localProvider: LocalFileStorageProvider;
  private azureProvider: AzureBlobStorageProvider;

  constructor() {
    this.localProvider = new LocalFileStorageProvider();
    this.azureProvider = new AzureBlobStorageProvider();
  }

  getActiveProvider(): FileStorageProvider {
    if (this.azureProvider.isEnabled()) {
      return this.azureProvider;
    }
    return this.localProvider;
  }

  getLocalProvider(): LocalFileStorageProvider {
    return this.localProvider;
  }

  getAzureProvider(): AzureBlobStorageProvider {
    return this.azureProvider;
  }

  async upload(file: Express.Multer.File, childId: number): Promise<StoredFile> {
    return this.getActiveProvider().upload(file, childId);
  }

  async download(filePath: string, provider: string = "local"): Promise<Buffer> {
    if (provider === "azure" && this.azureProvider.isEnabled()) {
      return this.azureProvider.download(filePath);
    }
    return this.localProvider.download(filePath);
  }

  async delete(filePath: string, provider: string = "local"): Promise<void> {
    if (provider === "azure" && this.azureProvider.isEnabled()) {
      return this.azureProvider.delete(filePath);
    }
    return this.localProvider.delete(filePath);
  }

  getUrl(filePath: string, provider: string = "local"): string {
    if (provider === "azure" && this.azureProvider.isEnabled()) {
      return this.azureProvider.getUrl(filePath);
    }
    return this.localProvider.getUrl(filePath);
  }
}

export const fileStorageService = new FileStorageService();
