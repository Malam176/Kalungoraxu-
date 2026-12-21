// Service worker minimal : rend le site installable comme une appli.
// Il ne met RIEN en cache : le site est toujours chargé à jour depuis le réseau,
// et le chat en direct n'est jamais servi depuis une copie ancienne.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", () => {});
