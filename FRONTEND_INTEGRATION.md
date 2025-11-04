## Frontend Integration

To use the video render service from your Next.js frontend, you need to configure Apollo Client to connect to the render service.

### Option 1: Add to existing Apollo Client (Recommended)

Update your Apollo Client configuration to include the render service endpoint:

```typescript
// In website-lyndium/src/lib/apollo-client.ts
// Add a separate client for render service or update the existing one
const RENDER_SERVICE_URL = process.env.NEXT_PUBLIC_RENDER_SERVICE_URL || 'http://localhost:4000/graphql';
```

### Option 2: Create separate Apollo Client instance

Create a dedicated Apollo Client for the render service:

```typescript
import { ApolloClient, InMemoryCache, HttpLink } from '@apollo/client';

const renderServiceClient = new ApolloClient({
  link: new HttpLink({
    uri: process.env.NEXT_PUBLIC_RENDER_SERVICE_URL || 'http://localhost:4000/graphql',
  }),
  cache: new InMemoryCache(),
});
```

Then update `use-video-render.ts` to use this client:

```typescript
import { renderServiceClient } from '@/lib/render-service-client';

// Use renderServiceClient instead of default Apollo Client
const { data } = useQuery(..., { client: renderServiceClient });
```

### Environment Variables

Add to your `.env.local`:

```
NEXT_PUBLIC_RENDER_SERVICE_URL=http://localhost:4000/graphql
```

For production, update to your deployed render service URL.

