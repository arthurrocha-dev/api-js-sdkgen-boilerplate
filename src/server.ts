import { SdkgenHttpServer } from "@sdkgen/node-runtime";

import { api } from "./api.js";

const PORT = parseInt(process.env.PORT ?? "8000");

const server = new SdkgenHttpServer(api, {});

server.listen(PORT);
