import { env, exports } from "cloudflare:workers";

/** Signs in as the seeded Renter through test sign-in and returns the cookie header to send. */
export async function signedInCookie(): Promise<string> {
  const res = await exports.default.fetch("http://localhost/api/v1/test/sign-in", {
    method: "POST",
  });
  const cookie = res.headers.get("set-cookie");
  if (!cookie) throw new Error(`Test sign-in failed with ${res.status}`);
  return cookie.split(";")[0]!;
}

/** A second Renter with a Move and one Task, to prove one Renter can't reach another's. */
export async function insertOtherRenter(): Promise<{ moveId: string; taskId: string }> {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare(
      "INSERT INTO renter (id, name, email, created_at, updated_at) VALUES ('other', 'Other', 'other@example.com', ?, ?)",
    ).bind(now, now),
    env.DB.prepare(
      "INSERT INTO move (id, renter_id, moving_day) VALUES ('other-move', 'other', '2027-06-01')",
    ),
    env.DB.prepare(
      `INSERT INTO task (id, move_id, template_id, origin, title, why, how_to, anchor, offset_days, due_date, date_source)
       VALUES ('other-task', 'other-move', 'forward_mail', 'core', 'Forward your mail', 'Why', 'How', 'moving_day', -7, '2027-05-25', '{"kind":"default"}')`,
    ),
  ]);
  return { moveId: "other-move", taskId: "other-task" };
}

export function request(path: string, cookie: string | undefined, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  if (cookie) headers.set("cookie", cookie);
  return exports.default.fetch(`http://localhost/api/v1${path}`, { ...init, headers });
}

export function patchTask(taskId: string, cookie: string | undefined, body: unknown) {
  return request(`/tasks/${taskId}`, cookie, {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}
