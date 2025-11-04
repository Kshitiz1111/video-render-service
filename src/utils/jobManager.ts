import { VideoRenderJob, VideoRenderStatus } from '../types/videoRender.js';

/**
 * In-memory job manager for tracking video rendering jobs.
 * Stores job status and progress in memory.
 * Can be upgraded to Redis/DB for production use.
 */
class JobManager {
  private jobs: Map<string, VideoRenderJob> = new Map();

  /**
   * Create a new rendering job with PENDING status.
   *
   * @param id - Unique job identifier
   * @returns Created job object
   */
  createJob(id: string): VideoRenderJob {
    const now = new Date().toISOString();
    const job: VideoRenderJob = {
      id,
      status: VideoRenderStatus.PENDING,
      createdAt: now,
      updatedAt: now,
    };
    this.jobs.set(id, job);
    return job;
  }

  /**
   * Get a job by its ID.
   *
   * @param id - Job identifier
   * @returns Job object or undefined if not found
   */
  getJob(id: string): VideoRenderJob | undefined {
    return this.jobs.get(id);
  }

  /**
   * Get all jobs, optionally filtered by userId.
   *
   * @param userId - Optional user ID filter
   * @returns Array of job objects
   */
  getJobs(userId?: string): VideoRenderJob[] {
    const allJobs = Array.from(this.jobs.values());
    if (userId) {
      // For now, return all jobs. In production, filter by userId
      return allJobs;
    }
    return allJobs;
  }

  /**
   * Update job status.
   *
   * @param id - Job identifier
   * @param status - New status
   */
  updateStatus(id: string, status: VideoRenderStatus): void {
    const job = this.jobs.get(id);
    if (job) {
      job.status = status;
      job.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Update job progress.
   *
   * @param id - Job identifier
   * @param progress - Progress percentage (0-100)
   */
  updateProgress(id: string, progress: number): void {
    const job = this.jobs.get(id);
    if (job) {
      job.progress = progress;
      job.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Set job download URL and mark as completed.
   *
   * @param id - Job identifier
   * @param downloadUrl - URL to download the rendered video
   */
  setDownloadUrl(id: string, downloadUrl: string): void {
    const job = this.jobs.get(id);
    if (job) {
      job.downloadUrl = downloadUrl;
      job.status = VideoRenderStatus.COMPLETED;
      job.progress = 100;
      job.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Set job error and mark as failed.
   *
   * @param id - Job identifier
   * @param error - Error message
   */
  setError(id: string, error: string): void {
    const job = this.jobs.get(id);
    if (job) {
      job.error = error;
      job.status = VideoRenderStatus.FAILED;
      job.updatedAt = new Date().toISOString();
    }
  }

  /**
   * Delete a job.
   *
   * @param id - Job identifier
   */
  deleteJob(id: string): void {
    this.jobs.delete(id);
  }
}

// Export singleton instance
export const jobManager = new JobManager();

