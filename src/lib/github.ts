/**
 * GitHub API client — used as the persistent data store on Vercel.
 * All reads/writes go to the GitHub repo via REST API.
 */

const GITHUB_API = "https://api.github.com";

function getConfig() {
  const TOKEN = process.env.GITHUB_TOKEN;
  const REPO = process.env.GITHUB_REPO; // e.g. "Hauntedwolf2000/Dinesh_Portofolio_2026"
  const BRANCH = process.env.GITHUB_BRANCH || "main";
  if (!TOKEN || !REPO) {
    throw new Error("GITHUB_TOKEN and GITHUB_REPO must be set in environment variables");
  }
  return { TOKEN, REPO, BRANCH };
}

async function ghFetch(path: string, options?: RequestInit) {
  const { TOKEN } = getConfig();
  return fetch(`${GITHUB_API}${path}`, {
    ...options,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${TOKEN}`,
      Accept: "application/vnd.github.v3+json",
      "Content-Type": "application/json",
      ...((options?.headers as Record<string, string>) || {}),
    },
  });
}

/** Read a JSON file from the GitHub repo. Returns default value if file doesn't exist. */
export async function readGitHubFile<T>(
  filePath: string,
  defaultValue: T
): Promise<{ data: T; sha: string }> {
  const { REPO, BRANCH } = getConfig();
  const res = await ghFetch(
    `/repos/${REPO}/contents/${filePath}?ref=${BRANCH}`
  );

  if (res.status === 404) {
    return { data: defaultValue, sha: "" };
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub read failed (${res.status}): ${text}`);
  }

  const json = await res.json();
  const content = Buffer.from(json.content, "base64").toString("utf-8");
  return { data: JSON.parse(content) as T, sha: json.sha as string };
}

/** Write a JSON file to the GitHub repo (creates or updates). */
export async function writeGitHubFile(
  filePath: string,
  data: unknown,
  sha: string,
  message?: string
): Promise<void> {
  const { REPO, BRANCH } = getConfig();
  const content = Buffer.from(JSON.stringify(data, null, 2)).toString("base64");

  const body: Record<string, unknown> = {
    message: message || `chore: update ${filePath}`,
    content,
    branch: BRANCH,
  };
  if (sha) body.sha = sha;

  const res = await ghFetch(`/repos/${REPO}/contents/${filePath}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub write failed (${res.status}): ${err}`);
  }
}

/** Upload a binary file (image, PDF, etc.) to the GitHub repo's public/resources folder. */
export async function uploadFileToGitHub(
  filePath: string,
  buffer: Buffer
): Promise<string> {
  const { REPO, BRANCH } = getConfig();

  // Check if file already exists (need SHA to overwrite)
  let sha = "";
  const checkRes = await ghFetch(
    `/repos/${REPO}/contents/${filePath}?ref=${BRANCH}`
  );
  if (checkRes.ok) {
    const existing = await checkRes.json();
    sha = existing.sha as string;
  }

  const content = buffer.toString("base64");
  const body: Record<string, unknown> = {
    message: `upload: ${filePath}`,
    content,
    branch: BRANCH,
  };
  if (sha) body.sha = sha;

  const res = await ghFetch(`/repos/${REPO}/contents/${filePath}`, {
    method: "PUT",
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`GitHub upload failed (${res.status}): ${err}`);
  }

  // Return raw GitHub URL — works as a public image/file URL
  return `https://raw.githubusercontent.com/${REPO}/${BRANCH}/${filePath}`;
}
