import { redirect } from "../../_lib/html";
import { endSession, type Env } from "../../_lib/session";

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const res = redirect(request, "/admin/login/", { notice: "You are logged out / Umetoka." });
  res.headers.append("Set-Cookie", await endSession(request, env));
  return res;
};
