import { videoRenderResolvers } from './videoRender.js';
import scalarResolvers from './scalars.js';

export default {
  ...scalarResolvers,
  Query: {
    ...videoRenderResolvers.Query,
  },
  Mutation: {
    ...videoRenderResolvers.Mutation,
  },
};

