import { VideoRenderJob, VideoRenderInput, VideoRenderStatus } from '../types/videoRender.js';
import { jobManager } from '../utils/jobManager.js';
import { renderService } from '../services/renderService.js';
import { randomUUID } from 'crypto';

/**
 * GraphQL resolvers for video rendering operations.
 */
export const videoRenderResolvers = {
  Query: {
    /**
     * Get a single video render job by ID.
     */
    getVideoRenderJob: (_: any, { id }: { id: string }): VideoRenderJob | null => {
      return jobManager.getJob(id) || null;
    },

    /**
     * Get all video render jobs, optionally filtered by userId.
     */
    getVideoRenderJobs: (_: any, { userId }: { userId?: string }): VideoRenderJob[] => {
      return jobManager.getJobs(userId);
    },
  },

  Mutation: {
    /**
     * Create a new video render job and start rendering process.
     */
    createVideoRenderJob: async (
      _: any,
      { input }: { input: VideoRenderInput }
    ): Promise<VideoRenderJob> => {
      // Generate unique job ID
      const jobId = randomUUID();

      // Create job in PENDING status
      const job = jobManager.createJob(jobId);

      // Start rendering process asynchronously
      renderService
        .renderVideo(jobId, input.projectData, input.settings)
        .catch((error) => {
          // Error is already handled in renderService
          console.error(`Failed to render video for job ${jobId}:`, error);
        });

      return job;
    },
  },
};

