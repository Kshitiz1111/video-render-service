import express from 'express';
import cors from 'cors';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import { readFileSync } from 'fs';
import { join } from 'path';
import dotenv from 'dotenv';
import resolvers from './resolvers/index.js';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 4000;
const BASE_PATH = `http://localhost:${PORT}`;

// Load GraphQL schema
const typeDefs = readFileSync(join(process.cwd(), 'schema.graphql'), 'utf-8');

// Create Express app
const app = express();

// Create Apollo Server
const server = new ApolloServer({
  typeDefs,
  resolvers,
  introspection: true,
});

// Start server function
async function startServer() {
  await server.start();

  // Apply middleware
  app.use(cors());
  app.use(express.json());

  // Serve static files from output directory
  app.use('/output', express.static(join(process.cwd(), 'output')));

  // Apply GraphQL endpoint
  app.use(
    '/graphql',
    expressMiddleware(server, {
      context: async ({ req }) => {
        return {
          userId: req.headers['x-user-id'] as string | undefined,
        };
      },
    })
  );

  // Health check endpoint
  app.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      service: 'video-render-service',
    });
  });

  // Start server
  app.listen(PORT, () => {
    console.log(`🚀 Video Render Service running on port ${PORT}`);
    console.log(`📍 GraphQL endpoint: ${BASE_PATH}/graphql`);
    console.log(`📍 Health check: ${BASE_PATH}/health`);
    console.log(`📍 Output directory: ${join(process.cwd(), 'output')}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
