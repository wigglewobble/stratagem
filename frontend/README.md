# Stratagem frontend

Follow the [root setup](../README.md) to install dependencies and start FastAPI on port 8000. For live development run `npm run dev` in this directory and open the URL Vite prints. Vite proxies the API and docs to FastAPI.

Run `npm run lint` and `npm run build` before testing. FastAPI serves the generated files under `/lab/`. Keep the server running and run `npm test` here. The Playwright Core suite uses installed Chrome. Set `BROWSER_CHANNEL=msedge` to use Edge or set `LAB_URL` to target another running instance, including the trailing slash.

Tests exercise both games, the maximum round count, history pagination, narrow screens, tournament standings and recovery after an interrupted request.
