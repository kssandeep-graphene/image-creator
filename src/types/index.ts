export interface Project {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  rules: string[];
  inputPrompt?: string;
  outputPrompt?: string;
  createdAt: Date;
  updatedAt: Date;
  isArchived: boolean;
  images: Image[];
  generations: Generation[];
}

export interface Image {
  id: string;
  filename: string;
  originalName?: string;
  url: string;
  thumbnailUrl?: string;
  cdnUrl?: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  isUploaded: boolean;
  isBaseImage: boolean;
  createdAt: Date;
  projectId?: string;
  project?: Project;
}

export interface Generation {
  id: string;
  prompt: string;
  negativePrompt?: string;
  model: string;
  aspectRatio?: string;
  width?: number;
  height?: number;
  numberOfImages: number;
  temperature?: number;
  safetyLevel?: string;
  status: GenerationStatus;
  error?: string;
  requestId?: string;
  createdAt: Date;
  completedAt?: Date;
  projectId: string;
  project: Project;
  generatedImages: Image[];
  baseImages: Image[];
}

export enum GenerationStatus {
  PENDING = 'PENDING',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED'
}

export interface ImageModel {
  id: string;
  name: string;
  supportsTextToImage: boolean;
  supportsImageToImage: boolean;
  supportedAspectRatios?: string[];
  supportsCustomDimensions: boolean;
  maxWidth?: number;
  maxHeight?: number;
}

export const IMAGE_MODELS: ImageModel[] = [
  {
    id: 'gemini-2.5-flash-image-preview',
    name: 'Gemini 2.5 Flash Image',
    supportsTextToImage: true,
    supportsImageToImage: true,
    supportedAspectRatios: undefined, // Can't specify aspect ratio
    supportsCustomDimensions: false,
  },
  {
    id: 'imagen-4-ultra',
    name: 'Imagen 4 Ultra',
    supportsTextToImage: true,
    supportsImageToImage: false,
    supportedAspectRatios: ['1:1', '9:16', '16:9', '3:4', '4:3'],
    supportsCustomDimensions: false,
  },
  {
    id: 'seedream-v4',
    name: 'Seedream 4',
    supportsTextToImage: true,
    supportsImageToImage: false,
    supportedAspectRatios: undefined,
    supportsCustomDimensions: true,
    maxWidth: 2048,
    maxHeight: 2048,
  },
  {
    id: 'seedream-v4-edit',
    name: 'Seedream 4 Edit',
    supportsTextToImage: false,
    supportsImageToImage: true,
    supportedAspectRatios: undefined,
    supportsCustomDimensions: true,
    maxWidth: 3183,
    maxHeight: 3183,
  }
];

export interface CreateProjectData {
  projectId: string;
  name: string;
  description?: string;
  rules: string[];
  inputPrompt?: string;
  outputPrompt?: string;
}

export interface GenerateImagesRequest {
  projectId: string;
  prompt: string;
  negativePrompt?: string;
  model: string;
  aspectRatio?: string;
  width?: number;
  height?: number;
  numberOfImages: number;
  baseImages?: string[]; // Image IDs for image-to-image generation
}
