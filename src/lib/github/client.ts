import "server-only";

const API = "https://api.github.com";
const UA = "pre-ai-days";

export class GitHubError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly rateLimited = false,
  ) {
    super(message);
    this.name = "GitHubError";
  }
}

const RETRYABLE = new Set([500, 502, 503, 504]);

async function request(
  url: string,
  init: RequestInit,
  attempt = 0,
): Promise<Response> {
  const res = await fetch(url, {
    ...init,
    headers: {
      "User-Agent": UA,
      "X-GitHub-Api-Version": "2022-11-28",
      ...init.headers,
    },
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });

  if (res.ok) return res;

  const rateLimited =
    (res.status === 403 || res.status === 429) &&
    (res.headers.get("x-ratelimit-remaining") === "0" ||
      res.headers.has("retry-after"));

  if (RETRYABLE.has(res.status) && attempt < 2) {
    await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
    return request(url, init, attempt + 1);
  }

  const body = await res.text().catch(() => "");
  throw new GitHubError(
    `GitHub ${res.status}: ${body.slice(0, 200)}`,
    res.status,
    rateLimited,
  );
}

export async function graphql<T>(
  token: string,
  query: string,
  variables: Record<string, unknown> = {},
): Promise<T> {
  const res = await request(`${API}/graphql`, {
    method: "POST",
    headers: {
      Authorization: `bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ query, variables }),
  });
  const json = (await res.json()) as {
    data?: T;
    errors?: { message: string; type?: string }[];
  };
  if (json.errors?.length) {
    const rateLimited = json.errors.some((e) => e.type === "RATE_LIMITED");
    throw new GitHubError(
      `GraphQL: ${json.errors.map((e) => e.message).join("; ")}`,
      rateLimited ? 429 : 400,
      rateLimited,
    );
  }
  if (!json.data) throw new GitHubError("GraphQL: empty response", 502);
  return json.data;
}

export async function rest<T>(token: string, path: string): Promise<T> {
  const res = await request(`${API}${path}`, {
    headers: {
      Authorization: `bearer ${token}`,
      Accept: "application/vnd.github+json",
    },
  });
  return (await res.json()) as T;
}
