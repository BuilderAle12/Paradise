import { createHandler } from "../../server/handler.js";
import { netlifyDb } from "../../server/db.js";

let handler;
export default async (req) => {
  handler ??= createHandler({ db: await netlifyDb() });
  return handler.api(req);
};

export const config = { path: "/api/*" };
