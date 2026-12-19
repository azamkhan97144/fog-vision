import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

export default defineConfig({
  // Relative asset URLs, so the build works from any folder, e.g. GitHub Pages' /fog-vision/.
  base: './',
  // Browsers only allow the camera on HTTPS (or localhost). A self-signed certificate
  // lets a phone on the same Wi-Fi open the dev server and still get the camera.
  plugins: [basicSsl()],
  // Listen on the LAN address, not just localhost, so a phone can reach it.
  server: { host: true },
  preview: { host: true },
});
