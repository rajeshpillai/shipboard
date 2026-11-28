// Code that runs for EVERY request (pages, server functions, API routes),
// in order, before and after the app answers it.
import type { StartMiddleware } from '@solidjs/vite-plugin';
import { createAPIHandler } from 'filesystem-routing/api';
import routes from 'virtual:file-routes';

/** A few headers that make the browser stricter with our pages. */
const securityHeaders: StartMiddleware = async (_event, next) => {
  const response = await next();
  response.headers.set('x-content-type-options', 'nosniff'); // no guessing file types
  response.headers.set('referrer-policy', 'same-origin'); // invite links don't leak to other sites
  response.headers.set('x-frame-options', 'DENY'); // nobody can put us in an iframe
  return response;
};

// createAPIHandler answers the GET/POST exports in src/routes/api.
export default [securityHeaders, createAPIHandler(routes)] satisfies StartMiddleware[];
