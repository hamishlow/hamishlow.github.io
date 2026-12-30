const SUPABASE_URL = Deno.env.get("SUPABASE_URL")?.replace(/\/$/, "");
const SITE_URL = "https://hamishlow.org/chicago2027/bets.html";
const FIRST_ACTIVITY_AFTER = Math.floor(Date.UTC(2025, 11, 31) / 1000);
const METERS_PER_MILE = 1609.344;
const RUNNERS = ["Ben", "Hamish"] as const;
type Runner = typeof RUNNERS[number];

interface StravaToken {
  access_token?: string;
  refresh_token?: string;
  expires_at?: number;
  scope?: string;
  athlete?: { id?: number };
}

interface StravaConnection {
  runner: Runner;
  athlete_id: number;
  access_token: string;
  refresh_token: string;
  expires_at: number;
  granted_scope: string;
  updated_at: string;
}

interface StravaActivity {
  sport_type?: string;
  type?: string;
  start_date_local?: string;
  distance?: number;
}

interface DailyMiles {
  activity_date: string;
  miles: number;
}

function requiredEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) throw new Error(`Missing required function secret: ${name}`);
  return value;
}

function serviceRoleKey(): string {
  const legacyKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacyKey) return legacyKey;

  const configuredKeys = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (configuredKeys) {
    const keys: unknown = JSON.parse(configuredKeys);
    if (typeof keys === "object" && keys !== null && "default" in keys) {
      const defaultKey = keys.default;
      if (typeof defaultKey === "string" && defaultKey) return defaultKey;
    }
  }
  throw new Error("Supabase secret key is unavailable to the function.");
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

async function databaseRequest<T>(path: string, init: RequestInit = {}): Promise<T | null> {
  if (!SUPABASE_URL) throw new Error("Supabase function environment is not configured.");
  const key = serviceRoleKey();
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: key,
      authorization: `Bearer ${key}`,
      "content-type": "application/json",
      ...(init.headers || {}),
    },
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Supabase request failed (${response.status}).`);
  return text ? JSON.parse(text) as T : null;
}

async function stravaTokenRequest(body: Record<string, string>): Promise<StravaToken> {
  const form = new URLSearchParams({
    client_id: requiredEnv("CHICAGO_STRAVA_CLIENT_ID"),
    client_secret: requiredEnv("CHICAGO_STRAVA_CLIENT_SECRET"),
    ...body,
  });
  const response = await fetch("https://www.strava.com/oauth/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: form,
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`Strava token request failed (${response.status}).`);
  return JSON.parse(text) as StravaToken;
}

function callbackUrl(): string {
  if (!SUPABASE_URL) throw new Error("Supabase function environment is not configured.");
  return `${SUPABASE_URL}/functions/v1/chicago-strava`;
}

function isRunner(value: unknown): value is Runner {
  return value === "Ben" || value === "Hamish";
}

async function startAuthorization(request: Request): Promise<Response> {
  if (request.headers.get("x-connect-secret") !== requiredEnv("CHICAGO_STRAVA_CONNECT_SECRET")) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }

  let body: { runner?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: "Choose Ben or Hamish." }, 400);
  }
  if (!isRunner(body.runner)) return jsonResponse({ error: "Choose Ben or Hamish." }, 400);

  const state = crypto.randomUUID();
  await databaseRequest(
    `chicago_strava_oauth_state?expires_at=lt.${encodeURIComponent(new Date().toISOString())}`,
    { method: "DELETE" },
  );
  await databaseRequest("chicago_strava_oauth_state", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      state,
      runner: body.runner,
      expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    }),
  });

  const authorize = new URL("https://www.strava.com/oauth/authorize");
  authorize.search = new URLSearchParams({
    client_id: requiredEnv("CHICAGO_STRAVA_CLIENT_ID"),
    redirect_uri: callbackUrl(),
    response_type: "code",
    approval_prompt: "auto",
    scope: "activity:read_all",
    state,
  }).toString();
  return jsonResponse({ authorization_url: authorize.toString() });
}

async function finishAuthorization(url: URL): Promise<Response> {
  const state = url.searchParams.get("state");
  if (!state) return jsonResponse({ error: "Missing OAuth state." }, 400);

  const runner = await databaseRequest<Runner>("rpc/chicago_consume_strava_state", {
    method: "POST",
    body: JSON.stringify({ p_state: state }),
  });
  if (!isRunner(runner)) return jsonResponse({ error: "OAuth state expired or already used." }, 400);
  if (url.searchParams.get("error")) {
    return Response.redirect(`${SITE_URL}?strava=denied&runner=${runner}#training-race`, 303);
  }

  const code = url.searchParams.get("code");
  if (!code) return jsonResponse({ error: "Missing Strava authorization code." }, 400);
  const token = await stravaTokenRequest({ code, grant_type: "authorization_code" });
  const scopes = String(token.scope || "").split(/[,\s]+/);
  if (!scopes.includes("activity:read_all")) {
    return jsonResponse({ error: "Strava authorization must include activity:read_all." }, 403);
  }
  if (!token.athlete?.id || !token.access_token || !token.refresh_token || !token.expires_at) {
    throw new Error("Strava returned an incomplete authorization response.");
  }

  await databaseRequest("chicago_strava_connections?on_conflict=runner", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({
      runner,
      athlete_id: token.athlete.id,
      access_token: token.access_token,
      refresh_token: token.refresh_token,
      expires_at: token.expires_at,
      granted_scope: scopes.join(" "),
      updated_at: new Date().toISOString(),
    }),
  });
  return Response.redirect(`${SITE_URL}?strava=connected&runner=${runner}#training-race`, 303);
}

function isRun(activity: StravaActivity): boolean {
  return (activity.sport_type !== undefined
    && ["Run", "TrailRun", "VirtualRun"].includes(activity.sport_type))
    || (!activity.sport_type && activity.type === "Run");
}

async function refreshConnection(connection: StravaConnection): Promise<StravaConnection> {
  if (connection.expires_at > Math.floor(Date.now() / 1000) + 3600) return connection;
  const token = await stravaTokenRequest({
    refresh_token: connection.refresh_token,
    grant_type: "refresh_token",
  });
  if (!token.access_token || !token.refresh_token || !token.expires_at) {
    throw new Error("Strava returned an incomplete token refresh response.");
  }

  const updated = {
    ...connection,
    access_token: token.access_token,
    refresh_token: token.refresh_token,
    expires_at: token.expires_at,
    updated_at: new Date().toISOString(),
  };
  await databaseRequest("chicago_strava_connections?on_conflict=runner", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify(updated),
  });
  return updated;
}

function validRaceDate(value: string | undefined): value is string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value < "2027-01-01") return false;
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value;
}

async function syncRunner(connection: StravaConnection, raceDate?: string) {
  const activeConnection = await refreshConnection(connection);
  const activityMetersByDate = new Map<string, number>();
  let trainingMeters = 0;
  let page = 1;

  while (true) {
    const activitiesUrl = new URL("https://www.strava.com/api/v3/athlete/activities");
    activitiesUrl.search = new URLSearchParams({
      after: String(FIRST_ACTIVITY_AFTER),
      per_page: "200",
      page: String(page),
    }).toString();
    const response = await fetch(activitiesUrl, {
      headers: { authorization: `Bearer ${activeConnection.access_token}` },
    });
    if (!response.ok) throw new Error(`Strava activities request failed for ${connection.runner} (${response.status}).`);
    const payload: unknown = await response.json();
    if (!Array.isArray(payload)
      || !payload.every((activity) => typeof activity === "object" && activity !== null)) {
      throw new Error("Strava returned an invalid activity list.");
    }

    for (const activity of payload as StravaActivity[]) {
      const distance = activity.distance;
      if (!isRun(activity) || typeof activity.start_date_local !== "string"
        || typeof distance !== "number" || !Number.isFinite(distance) || distance < 0) continue;
      const localDate = activity.start_date_local.slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(localDate)) continue;
      if (localDate >= "2026-01-01" && localDate < "2027-01-01") {
        activityMetersByDate.set(localDate, (activityMetersByDate.get(localDate) || 0) + distance);
      }
      if (localDate >= "2027-01-01" && localDate < "2028-01-01"
        && (!raceDate || localDate < raceDate)) {
        activityMetersByDate.set(localDate, (activityMetersByDate.get(localDate) || 0) + distance);
      }
      if (raceDate && localDate >= "2027-01-01" && localDate < raceDate) {
        trainingMeters += distance;
      }
    }
    if (payload.length < 200) break;
    page++;
  }

  const daily: DailyMiles[] = [];
  for (const year of [2026, 2027]) {
    const daysInYear = (Date.UTC(year + 1, 0, 1) - Date.UTC(year, 0, 1)) / 86_400_000;
    for (let day = 0; day < daysInYear; day++) {
      const date = new Date(Date.UTC(year, 0, day + 1)).toISOString().slice(0, 10);
      if (year === 2027 && raceDate && date >= raceDate) break;
      daily.push({
        activity_date: date,
        miles: Math.round(((activityMetersByDate.get(date) || 0) / METERS_PER_MILE) * 100) / 100,
      });
    }
  }
  const trainingMiles = Math.round((trainingMeters / METERS_PER_MILE) * 100) / 100;
  await databaseRequest("rpc/chicago_replace_strava_mileage", {
    method: "POST",
    body: JSON.stringify({
      p_runner: connection.runner,
      p_daily: daily,
      p_training_miles: raceDate ? trainingMiles : null,
    }),
  });
  return {
    runner: connection.runner,
    ...(raceDate ? { training_miles: trainingMiles } : {}),
  };
}

async function syncMileage(request: Request): Promise<Response> {
  if (request.headers.get("x-sync-secret") !== requiredEnv("CHICAGO_STRAVA_SYNC_SECRET")) {
    return jsonResponse({ error: "Unauthorized." }, 401);
  }

  const requestedRunner = new URL(request.url).searchParams.get("runner") || "both";
  if (requestedRunner !== "both" && !isRunner(requestedRunner)) {
    return jsonResponse({ error: "Runner must be both, Ben, or Hamish." }, 400);
  }
  const runners = requestedRunner === "both" ? RUNNERS : [requestedRunner];
  const raceDate = Deno.env.get("CHICAGO_RACE_DATE");
  if (raceDate && !validRaceDate(raceDate)) {
    return jsonResponse({ error: "CHICAGO_RACE_DATE must be a valid race date in YYYY-MM-DD format." }, 500);
  }
  const connections = await databaseRequest<StravaConnection[]>(
    "chicago_strava_connections?select=*&order=runner",
  );
  if (!connections) throw new Error("Could not read Strava connections.");
  const missing = runners.filter((runner) => !connections.some((connection) => connection.runner === runner));
  if (missing.length) {
    return jsonResponse({ error: `Connect the selected Strava account first. Missing: ${missing.join(", ")}.` }, 409);
  }

  const totals: Array<{ runner: Runner; training_miles?: number }> = [];
  for (const runner of runners) {
    const connection = connections.find((item) => item.runner === runner);
    if (!connection) throw new Error(`Could not find the ${runner} Strava connection.`);
    totals.push(await syncRunner(connection, raceDate));
  }
  return jsonResponse({
    ok: true,
    totals,
    missing_runners: RUNNERS.filter((runner) => !connections.some((connection) => connection.runner === runner)),
  });
}

Deno.serve(async (request: Request) => {
  const url = new URL(request.url);
  try {
    if (request.method === "GET" && (url.searchParams.has("code") || url.searchParams.has("error"))) {
      return await finishAuthorization(url);
    }
    if (request.method === "POST" && url.searchParams.get("action") === "start") {
      return await startAuthorization(request);
    }
    if (request.method === "POST" && url.searchParams.get("action") === "sync") {
      return await syncMileage(request);
    }
    return jsonResponse({ error: "Not found." }, 404);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected integration error.";
    return jsonResponse({ error: message }, 500);
  }
});
