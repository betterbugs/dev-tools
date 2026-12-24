// Nothing in this app registers a service worker, but browsers that once had one
// installed on this origin (e.g. an old PWA build) keep requesting /sw.js, which
// otherwise falls into the [slug] route and errors under `output: 'export'`.
// Serve a worker that unregisters itself so those clients stop asking.
export const dynamic = 'force-static';

export function GET() {
  const body = `self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', () => {
  self.registration.unregister();
});
`;
  return new Response(body, {
    headers: {
      'Content-Type': 'application/javascript; charset=utf-8',
      'Cache-Control': 'no-cache',
    },
  });
}
