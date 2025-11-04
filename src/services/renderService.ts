import { renderVideo } from "@twick/renderer";
import { VideoRenderSettings } from "../types/videoRender.js";
import { jobManager } from "../utils/jobManager.js";
import { VideoRenderStatus } from "../types/videoRender.js";
import { storageService } from "./storageService.js";
import { createRequire } from "module";
import path from "path";
import fs from "fs";

const require = createRequire(import.meta.url);

function resolveVisualizerProjectPath(): string {
  try {
    const visualizerPath = require.resolve("@twick/visualizer/package.json");
    const visualizerDir = path.dirname(visualizerPath);
    const distPath = path.join(visualizerDir, "dist", "project.js");

    if (fs.existsSync(distPath)) {
      const relativePath = path.relative(process.cwd(), distPath);
      return relativePath.split(path.sep).join("/");
    }

    const srcPath = path.join(visualizerDir, "src", "project.ts");
    if (fs.existsSync(srcPath)) {
      const relativePath = path.relative(process.cwd(), srcPath);
      const normalizedPath = relativePath.split(path.sep).join("/");

      console.log(
        `Resolved path: ${normalizedPath}, using module name format for better Vite resolution`
      );
      return "@twick/visualizer/src/project.ts";
    }

    return "@twick/visualizer/src/project.ts";
  } catch (error) {
    console.warn("Could not resolve visualizer path:", error);
    return "@twick/visualizer/src/project.ts";
  }
}

class RenderService {
  async renderVideo(
    jobId: string,
    projectData: any,
    settings?: VideoRenderSettings
  ): Promise<string> {
    const platformIsWindows = process.platform === "win32";

    try {
      jobManager.updateStatus(jobId, VideoRenderStatus.PROCESSING);
      jobManager.updateProgress(jobId, 0);

      const { input } = projectData;
      const { properties } = input;

      const mergedSettings = {
        logProgress: true,
        outDir: "./output",
        outFile: `${jobId}.mp4`,
        quality: settings?.quality || "medium",
        projectSettings: {
          exporter: { name: "@twick/core/wasm" },
          size: {
            x: settings?.width || properties?.width || 720,
            y: settings?.height || properties?.height || 1280,
          },
        },
        puppeteer: {
          args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
            "--disable-accelerated-2d-canvas",
            "--disable-gpu",
            "--disable-software-rasterizer",
            "--no-zygote",
            "--single-process",
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            "--disable-features=site-per-process,IsolateOrigins",
            "--disable-web-security",
            // Only use pipe on Windows (Linux/Replit use WebSocket)
            ...(platformIsWindows ? ["--remote-debugging-pipe"] : []),
          ],
          timeout: 300000,
          headless: true,
          ignoreDefaultArgs: ["--disable-extensions"],
          dumpio: true,
          // Only use pipe connection on Windows
          pipe: platformIsWindows ? true : false,
        },
        viteConfig: {
          server: {
            hmr: false,
            watch: null,
            // Let Vite choose port automatically (don't force a port)
          },
          build: {
            rollupOptions: {
              output: { manualChunks: undefined },
            },
          },
        },
        onProgress: (progress: number) => {
          jobManager.updateProgress(jobId, Math.round(progress));
        },
      };

      const projectFilePath = resolveVisualizerProjectPath();
      console.log(
        `Rendering with project file path: ${projectFilePath}\nPlatform: ${process.platform}, Using pipe connection: ${platformIsWindows}`
      );

      let retries = platformIsWindows ? 2 : 0;
      let filePath: string | null = null;

      while (retries >= 0) {
        try {
          filePath = await renderVideo({
            projectFile: projectFilePath,
            variables: projectData,
            settings: mergedSettings,
          });
          break; // success
        } catch (error: any) {
          const message = error?.message || "Unknown error";
          console.error(`Render attempt failed: ${message}`);

          // Try capturing debug info if available
          try {
            const debugDir = `./debug`;
            if (!fs.existsSync(debugDir)) fs.mkdirSync(debugDir);
            fs.writeFileSync(
              path.join(debugDir, `${jobId}-error.txt`),
              message
            );
          } catch (debugErr) {
            console.warn("Failed to write debug info:", debugErr);
          }

          if (retries > 0 && message.includes("frame was detached")) {
            console.warn(
              `Render failed due to frame detachment (${retries} retries left). Restarting browser in 2 seconds...`
            );
            retries--;
            await new Promise((r) => setTimeout(r, 2000));
            continue;
          }

          throw error;
        }
      }

      if (!filePath) throw new Error("Failed to render video after retries");

      jobManager.updateProgress(jobId, 100);
      const filename = `${jobId}.mp4`;
      const downloadUrl = await storageService.saveVideo(filePath, filename);
      const baseUrl = storageService.getBaseUrl();
      const fullUrl = downloadUrl.startsWith("http")
        ? downloadUrl
        : `${baseUrl}${downloadUrl}`;

      jobManager.setDownloadUrl(jobId, fullUrl);
      console.log(`✅ Successfully rendered video for job ${jobId}: ${fullUrl}`);
      return fullUrl;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Render error for job ${jobId}: ${message}`);
      if (platformIsWindows && message.includes("frame was detached")) {
        const note =
          message +
          "\n\nNote: Video rendering on Windows may be unstable. Consider using Linux, macOS, or WSL2 for production rendering.";
        jobManager.setError(jobId, note);
        throw new Error(note);
      }
      jobManager.setError(jobId, message);
      throw error;
    }
  }
}

export const renderService = new RenderService();
