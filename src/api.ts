import { ApiConfig } from "./generated/contract.js";
import { mysql } from "./infra/database/mysql.js";
import { UsersFactory } from "./main/factories";
import "./presentation/controllers/users.controller.js";

export const api = new ApiConfig();

UsersFactory.createUsersController(mysql, api);
