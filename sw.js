// Shared with the page so the two can never disagree about the version.
// Relative to this file's URL, so it resolves under whatever base path the
// app is deployed to.
importScripts('version.js');

const VERSION = APP_VERSION;
const CACHE_PREFIX = 'rubiks-cube-';
const CACHE_NAME = `${CACHE_PREFIX}v${VERSION}`;
// Derive base path from SW location (e.g. '' for user site, '/rubiks-cube' for project site)
const BASE = self.location.pathname.replace(/\/sw\.js$/i, '') || '';
const urlsToCache = [
  BASE + '/',
  BASE + '/index.html',
  BASE + '/version.js',
  BASE + '/manifest.json',
  BASE + '/src/styles.css',
  BASE + '/src/app.js',
  BASE + '/src/core/cube.js',
  BASE + '/src/core/cubeState.js',
  BASE + '/src/core/stepSession.js',
  BASE + '/src/rendering/cubeRenderer.js',
  BASE + '/src/rendering/highlightManager.js',
  BASE + '/src/strategies/rotationStrategy.js',
  BASE + '/src/strategies/solverStrategy.js',
  BASE + '/src/strategies/solverEngineBase.js',
  BASE + '/src/strategies/sharedStages.js',
  BASE + '/src/strategies/layeredMethodSolver.js',
  BASE + '/src/strategies/cfopMethodSolver.js',
  BASE + '/src/controllers/uiController.js',
  BASE + '/src/controllers/arcballRotation.js',
  BASE + '/src/controllers/turnArbiter.js',
  BASE + '/src/controllers/panelPosition.js',
  BASE + '/src/controllers/centerSlice.js',
  BASE + '/src/controllers/graphPlacement.js',
  BASE + '/src/core/stickerGraph.js',
  BASE + '/src/rendering/graphView.js',
  // Icon files
  BASE + '/images/favicon.ico',
  BASE + '/images/favicon.png',
  BASE + '/images/apple-touch-icon.png',
  BASE + '/images/icon-192x192.png',
  BASE + '/images/icon-384x384.png',
  BASE + '/images/icon-512x512.png',
  'https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'
];

// Install event - cache resources
self.addEventListener('install', event => {
  console.log('[ServiceWorker] Install event, version:', VERSION);
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[ServiceWorker] Caching app shell');
        // cache: 'reload' skips the HTTP cache. Without it a visit in the
        // last ten minutes (Pages' max-age) hands this new version the
        // previous build's files, and they stay until the next release.
        return cache.addAll(urlsToCache.map(url => new Request(url, { cache: 'reload' })));
      })
      .then(() => self.skipWaiting()) // Activate immediately
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
  console.log('[ServiceWorker] Activate event, version:', VERSION);
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          // The origin is shared with every other app on this github.io
          // account, and so is CacheStorage: only ever delete our own caches.
          if (cacheName.startsWith(CACHE_PREFIX) && cacheName !== CACHE_NAME) {
            console.log('[ServiceWorker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      // Notify all clients about the update
      return self.clients.matchAll().then(clients => {
        clients.forEach(client => {
          client.postMessage({
            type: 'UPDATE_AVAILABLE',
            version: VERSION
          });
        });
      });
    }).then(() => self.clients.claim())
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response
        if (response) {
          return response;
        }

        // Clone the request
        const fetchRequest = event.request.clone();

        return fetch(fetchRequest).then(response => {
          // Check if valid response
          if (!response || response.status !== 200 || (response.type !== 'basic' && response.type !== 'cors')) {
            return response;
          }

          // Clone the response
          const responseToCache = response.clone();

          caches.open(CACHE_NAME)
            .then(cache => {
              cache.put(event.request, responseToCache);
            });

          return response;
        });
      })
  );
});

// Listen for messages from clients
self.addEventListener('message', event => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  if (event.data && event.data.type === 'CHECK_UPDATE') {
    // Send current version to client
    event.ports[0].postMessage({
      type: 'CURRENT_VERSION',
      version: VERSION
    });
  }
});
