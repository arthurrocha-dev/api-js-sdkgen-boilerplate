import { ApiConfig } from "./generated/contract.js";
import { mysql } from "./infra/database/mysql.js";
import { PostFactory } from "./main/factories/post.factory.js";

export const api = new ApiConfig();

PostFactory.createController(mysql, api);
