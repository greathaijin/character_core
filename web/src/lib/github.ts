import type {
  CharacterBundle,
  CharacterCoreV1,
  DialogueExample,
  PawCharacterConfig,
} from "../types";
import { createDefaultPawConfig } from "./schema";

export interface GitHubConfig {
  owner: string;
  repo: string;
  token: string;
}

export const DEFAULT_GITHUB_CONFIG: GitHubConfig = {
  owner: "greathaijin",
  repo: "character_core",
  token: "",
};

const API_BASE = "https://api.github.com";

function buildHeaders(token?: string, extra?: Record<string, string>): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    ...extra,
  };
  if (token?.trim()) {
    headers.Authorization = `Bearer ${token.trim()}`;
  }
  return headers;
}

async function ghFetch<T>(
  path: string,
  config: GitHubConfig,
  init?: RequestInit,
): Promise<T> {
  const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
  const res = await fetch(url, {
    ...init,
    headers: buildHeaders(config.token, init?.headers as Record<string, string> | undefined),
  });
  if (!res.ok) {
    let detail = `${res.status} ${res.statusText}`;
    try {
      const body = (await res.json()) as { message?: string };
      if (body.message) detail = `${res.status}: ${body.message}`;
    } catch {
      // ignore json parse error
    }
    throw new Error(detail);
  }
  return (await res.json()) as T;
}

function decodeBase64Utf8(base64: string): string {
  const clean = base64.replace(/\s+/g, "");
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder("utf-8").decode(bytes);
}

function parseVersionTuple(tagOrBranch: string): [number, number, number] | null {
  const m = tagOrBranch.match(/v?(\d+)\.(\d+)\.(\d+)$/);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3])];
}

function compareVersions(a: [number, number, number], b: [number, number, number]): number {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

export interface BranchChoice {
  name: string;
  isDefaultSuggested: boolean;
}

export async function listTargetBranches(config: GitHubConfig): Promise<BranchChoice[]> {
  const [branches, releases] = await Promise.all([
    ghFetch<Array<{ name: string }>>(
      `/repos/${config.owner}/${config.repo}/branches?per_page=100`,
      config,
    ),
    ghFetch<Array<{ tag_name: string; draft: boolean }>>(
      `/repos/${config.owner}/${config.repo}/releases?per_page=50`,
      config,
    ).catch(() => []),
  ]);

  const publishedTags = new Set(
    releases.filter((r) => !r.draft).map((r) => r.tag_name),
  );

  const releaseBranches = branches
    .map((b) => b.name)
    .filter((name) => name.startsWith("release/v"))
    .filter((name) => {
      const ver = name.replace(/^release\//, "");
      return !publishedTags.has(ver);
    })
    .sort((a, b) => {
      const va = parseVersionTuple(a) ?? [999, 999, 999];
      const vb = parseVersionTuple(b) ?? [999, 999, 999];
      return compareVersions(va, vb);
    });

  const suggested = releaseBranches[0] ?? "main";
  const allNames = branches.map((b) => b.name);
  if (!allNames.includes("main")) allNames.unshift("main");

  return allNames.map((name) => ({
    name,
    isDefaultSuggested: name === suggested,
  }));
}

export async function listProductionCharacters(
  config: GitHubConfig,
  ref: string,
): Promise<string[]> {
  const items = await ghFetch<Array<{ name: string; type: string }>>(
    `/repos/${config.owner}/${config.repo}/contents/production?ref=${encodeURIComponent(ref)}`,
    config,
  );
  return items
    .filter((item) => item.type === "dir")
    .map((item) => item.name)
    .sort();
}

async function fetchRepoTextFile(
  config: GitHubConfig,
  path: string,
  ref: string,
): Promise<string | null> {
  try {
    const file = await ghFetch<{ content?: string; encoding?: string }>(
      `/repos/${config.owner}/${config.repo}/contents/${path}?ref=${encodeURIComponent(ref)}`,
      config,
    );
    if (file.content && file.encoding === "base64") {
      return decodeBase64Utf8(file.content);
    }
    return null;
  } catch (err) {
    if (err instanceof Error && err.message.startsWith("404")) {
      return null;
    }
    throw err;
  }
}

export function buildRepoRawUrl(
  config: GitHubConfig,
  ref: string,
  repoPath: string,
): string {
  return `https://raw.githubusercontent.com/${config.owner}/${config.repo}/${encodeURIComponent(ref)}/${repoPath}`;
}

export async function loadCharacterBundle(
  config: GitHubConfig,
  characterId: string,
  ref: string,
): Promise<CharacterBundle> {
  const base = `production/${characterId}`;
  const coreText = await fetchRepoTextFile(config, `${base}/character_core.json`, ref);
  if (!coreText) {
    throw new Error(`${base}/character_core.json が見つかりません`);
  }
  const core = JSON.parse(coreText) as CharacterCoreV1;

  const examplesText = await fetchRepoTextFile(config, `${base}/dialogue_examples.jsonl`, ref);
  const dialogueExamples: DialogueExample[] = examplesText
    ? examplesText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean)
        .map((l) => JSON.parse(l) as DialogueExample)
    : [];

  const pawText = await fetchRepoTextFile(config, `${base}/paw_config.json`, ref);
  const pawConfig: PawCharacterConfig = pawText
    ? { ...createDefaultPawConfig(), ...(JSON.parse(pawText) as Partial<PawCharacterConfig>) }
    : createDefaultPawConfig();

  return {
    characterId,
    core,
    dialogueExamples,
    pawConfig,
    avatarUpload: null,
  };
}

export interface CreateCharacterPrParams {
  config: GitHubConfig;
  baseBranch: string;
  bundle: CharacterBundle;
  prTitle: string;
  prBody: string;
  isNewCharacter: boolean;
}

export interface CreatedPrResult {
  prNumber: number;
  prUrl: string;
  branchName: string;
}

export async function createCharacterPullRequest(
  params: CreateCharacterPrParams,
): Promise<CreatedPrResult> {
  const { config, baseBranch, bundle, prTitle, prBody, isNewCharacter } = params;
  if (!config.token.trim()) {
    throw new Error("PRを作成するには GitHub Personal Access Token が必要です");
  }

  const baseRef = await ghFetch<{ object: { sha: string } }>(
    `/repos/${config.owner}/${config.repo}/git/ref/heads/${encodeURIComponent(baseBranch)}`,
    config,
  );
  const baseCommitSha = baseRef.object.sha;

  const baseCommit = await ghFetch<{ tree: { sha: string } }>(
    `/repos/${config.owner}/${config.repo}/git/commits/${baseCommitSha}`,
    config,
  );
  const baseTreeSha = baseCommit.tree.sha;

  const dir = `production/${bundle.characterId}`;
  const filesToCommit: Array<{
    path: string;
    content: string;
    encoding: "utf-8" | "base64";
  }> = [
    {
      path: `${dir}/character_core.json`,
      content: `${JSON.stringify(bundle.core, null, 2)}\n`,
      encoding: "utf-8",
    },
    {
      path: `${dir}/paw_config.json`,
      content: `${JSON.stringify(bundle.pawConfig, null, 2)}\n`,
      encoding: "utf-8",
    },
  ];

  if (bundle.dialogueExamples.length > 0) {
    const jsonl = bundle.dialogueExamples.map((ex) => JSON.stringify(ex)).join("\n") + "\n";
    filesToCommit.push({
      path: `${dir}/dialogue_examples.jsonl`,
      content: jsonl,
      encoding: "utf-8",
    });
  }

  if (bundle.avatarUpload) {
    filesToCommit.push({
      path: `${dir}/${bundle.avatarUpload.filename}`,
      content: bundle.avatarUpload.base64,
      encoding: "base64",
    });
  }

  const treeEntries = await Promise.all(
    filesToCommit.map(async (f) => {
      const blob = await ghFetch<{ sha: string }>(
        `/repos/${config.owner}/${config.repo}/git/blobs`,
        config,
        {
          method: "POST",
          body: JSON.stringify({
            content: f.content,
            encoding: f.encoding,
          }),
        },
      );
      return {
        path: f.path,
        mode: "100644" as const,
        type: "blob" as const,
        sha: blob.sha,
      };
    }),
  );

  const newTree = await ghFetch<{ sha: string }>(
    `/repos/${config.owner}/${config.repo}/git/trees`,
    config,
    {
      method: "POST",
      body: JSON.stringify({
        base_tree: baseTreeSha,
        tree: treeEntries,
      }),
    },
  );

  const commitMessage = isNewCharacter
    ? `feat(character): add ${bundle.characterId}`
    : `chore(character): update ${bundle.characterId}`;

  const newCommit = await ghFetch<{ sha: string }>(
    `/repos/${config.owner}/${config.repo}/git/commits`,
    config,
    {
      method: "POST",
      body: JSON.stringify({
        message: commitMessage,
        tree: newTree.sha,
        parents: [baseCommitSha],
      }),
    },
  );

  const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
  const prefix = isNewCharacter ? "feat" : "chore";
  const branchName = `${prefix}/char-${bundle.characterId}-${stamp}`;

  await ghFetch(
    `/repos/${config.owner}/${config.repo}/git/refs`,
    config,
    {
      method: "POST",
      body: JSON.stringify({
        ref: `refs/heads/${branchName}`,
        sha: newCommit.sha,
      }),
    },
  );

  const pr = await ghFetch<{ number: number; html_url: string }>(
    `/repos/${config.owner}/${config.repo}/pulls`,
    config,
    {
      method: "POST",
      body: JSON.stringify({
        title: prTitle,
        body: prBody,
        head: branchName,
        base: baseBranch,
      }),
    },
  );

  return {
    prNumber: pr.number,
    prUrl: pr.html_url,
    branchName,
  };
}
