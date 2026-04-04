self.addEventListener('install', (event) => {
  console.log('Service Worker installing.');
});

self.addEventListener('activate', (event) => {
  console.log('Service Worker activating.');
});

self.addEventListener('fetch', (event) => {
  // Pass-through for now
});

self.addEventListener('push', (event) => {
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png',
    badge: 'https://cdn-icons-png.flaticon.com/512/2964/2964514.png'
  };
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});
