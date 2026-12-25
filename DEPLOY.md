# Deploy Titan Flight Simulator

## Option 1: Vercel
1. Push this project to GitHub.
2. Import the repo into Vercel.
3. Vercel will detect `vercel.json` automatically.
4. Build command: `npm install --legacy-peer-deps && npm run build`
5. Output directory: `dist`

## Option 2: Netlify
1. Push this project to GitHub.
2. Import the repo into Netlify.
3. Netlify will detect `netlify.toml` automatically.
4. Build command: `npm install --legacy-peer-deps && npm run build`
5. Publish directory: `dist`

## Option 3: Manual static hosting
1. Run:
   - `npm install --legacy-peer-deps`
   - `npm run build`
2. Upload the `dist/` folder to any static host.

## Notes
- This project builds as a Vite static app.
- The generated build is in `dist/`.
- Because the project uses a single-file Vite plugin, the production output is easy to host.
