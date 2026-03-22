import { buildContainer } from "../di/container.js";
import { buildApp } from "./app.js";

async function main() {
  const c = buildContainer();
  const app = await buildApp(c);
  await app.listen({ port: c.env.PORT, host: "0.0.0.0" });
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
