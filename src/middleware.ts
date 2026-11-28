// Code that runs for EVERY request (pages, server functions, API routes),
// in order, before and after the app answers it.
import type { StartMiddleware } from '@solidjs/vite-plugin';
import { createAPIHandler } from 'filesystem-routing/api';
import routes from 'virtual:file-routes';
import { env } from 'virtual:solid-env/server';

const publicOrigin = new URL(env.APP_URL ?? 'http://localhost:3000').origin;

/**
 * Behind Caddy, the browser talks HTTPS to Caddy, and Caddy talks plain HTTP
 * to us. So the request we see says "http://…". Left alone, our redirects
 * would send people to http:// and our same-origin check would see a
 * different origin from the browser's. A proxy says it forwarded the request
 * (X-Forwarded-Proto); then we rebuild the request with our public address.
 * We never copy a host from the headers: the address comes from APP_URL.
 */
const behindProxy: StartMiddleware = (event, next) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.headers.has('x-forwarded-proto') && url.origin !== publicOrigin) {
    const hasBody = request.method !== 'GET' && request.method !== 'HEAD';
    event.request = new Request(new URL(url.pathname + url.search, publicOrigin), {
      method: request.method,
      headers: request.headers,
      body: hasBody ? request.body : undefined,
      signal: request.signal,
      // @ts-expect-error Node needs this to pass a streamed body on
      duplex: hasBody ? 'half' : undefined,
    });
  }
  return next();
};

/** A few headers that make the browser stricter with our pages. */
const securityHeaders: StartMiddleware = async (_event, next) => {
  const response = await next();
  response.headers.set('x-content-type-options', 'nosniff'); // no guessing file types
  response.headers.set('referrer-policy', 'same-origin'); // invite links don't leak to other sites
  response.headers.set('x-frame-options', 'DENY'); // nobody can put us in an iframe
  return response;
};

// createAPIHandler answers the GET/POST exports in src/routes/api.
export default [behindProxy, securityHeaders, createAPIHandler(routes)] satisfies StartMiddleware[];
