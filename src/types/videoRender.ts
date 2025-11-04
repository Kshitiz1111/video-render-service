export interface VideoRenderJob {
  id: string;
  status: VideoRenderStatus;
  progress?: number;
  downloadUrl?: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export enum VideoRenderStatus {
  PENDING = 'PENDING',
  PROCESSING = 'PROCESSING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
}

export interface VideoRenderSettings {
  width: number;
  height: number;
  fps?: number;
  quality?: string;
}

export interface VideoRenderInput {
  projectData: any;
  settings?: VideoRenderSettings;
}

