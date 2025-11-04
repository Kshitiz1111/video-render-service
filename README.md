# Video Render Service

Video rendering and export service with GraphQL API for Twick video editor.

## Features

- GraphQL API for video rendering jobs
- Status polling with 2-second intervals
- Local file storage (default) with optional S3 upload
- Progress tracking for rendering jobs
- Error handling and job status management

## Setup

1. Install dependencies:
```bash
npm install
```

2. Configure environment variables (optional for S3):
```bash
# S3 Configuration (optional)
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=your_region
AWS_S3_BUCKET=your_bucket_name

# Server Configuration
PORT=4000
```

3. Build the project:
```bash
npm run build
```

4. Start the server:
```bash
npm start
# or for development
npm run dev
```

## GraphQL API

### Mutations

#### createVideoRenderJob
Creates a new video rendering job.

```graphql
mutation {
  createVideoRenderJob(input: {
    projectData: { ... }
    settings: {
      width: 720
      height: 1280
      fps: 30
      quality: "medium"
    }
  }) {
    id
    status
    progress
    downloadUrl
    error
    createdAt
  }
}
```

### Queries

#### getVideoRenderJob
Get status of a specific rendering job.

```graphql
query {
  getVideoRenderJob(id: "job-id") {
    id
    status
    progress
    downloadUrl
    error
    createdAt
    updatedAt
  }
}
```

## Usage

The service automatically:
- Creates jobs when requested
- Renders videos asynchronously
- Updates job status and progress
- Stores videos locally (or S3 if configured)
- Provides download URLs when complete

## Integration

See `website-lyndium/src/components/TwickEditor` for frontend integration example using the `useVideoRender` hook.

