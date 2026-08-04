import dotenv from "dotenv";
import { createAppContext } from "../app/context.js";
import { startScheduler } from "../scheduler/run-cycle.js";
import { createApp } from "./server.js";

dotenv.config();

const ctx = createAppContext();
const app = createApp(ctx);
const { port, enableScheduler } = ctx.config.web;

app.listen(port, () => {
  console.log(`Positon web UI: http://localhost:${port}`);
  if (enableScheduler) {
    const handle = startScheduler(ctx.client, ctx.config);
    console.log(`Scheduler: ${ctx.config.scheduler.pollCron}`);
    process.on("SIGINT", () => {
      handle.stop();
      process.exit(0);
    });
  }
});
