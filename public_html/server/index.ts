import { createServer } from "node:http";
import { createApp } from "./app";
import { loadConfig } from "./config";

const config = loadConfig();
const server = createServer(
  createApp({
    staticDir: config.staticDir,
    positonUpstreamUrl: config.positonUpstreamUrl,
  }),
);

server.listen(config.port, config.host, () => {
  const mode = config.staticDir ? "app + API" : "API only";
  console.log(
    `Server listening on http://${config.host}:${config.port} (${mode})`,
  );
});
