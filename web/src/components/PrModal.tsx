import { useState } from "react";
import { ExternalLink, GitPullRequest, X } from "lucide-react";
import type { CharacterBundle, ValidationIssue } from "../types";
import {
  createCharacterPullRequest,
  type BranchChoice,
  type CreatedPrResult,
  type GitHubConfig,
} from "../lib/github";
import { Field, inputClass, textareaClass } from "./FormPrimitives";

export function PrModal({
  open,
  onClose,
  githubConfig,
  branches,
  defaultBaseBranch,
  bundle,
  isNewCharacter,
  validationIssues,
  idError,
  onOpenGitHubSettings,
}: {
  open: boolean;
  onClose: () => void;
  githubConfig: GitHubConfig;
  branches: BranchChoice[];
  defaultBaseBranch: string;
  bundle: CharacterBundle;
  isNewCharacter: boolean;
  validationIssues: ValidationIssue[];
  idError: string | null;
  onOpenGitHubSettings: () => void;
}) {
  const displayName = bundle.core.identity.name.canonical || bundle.characterId;
  const [baseBranch, setBaseBranch] = useState(defaultBaseBranch);
  const [title, setTitle] = useState(
    isNewCharacter
      ? `feat(character): add ${displayName} (${bundle.characterId})`
      : `chore(character): update ${displayName} (${bundle.characterId})`,
  );
  const [body, setBody] = useState(
    `Character Core Studio (GitHub Pages) から作成・編集しました。\n\n- Character ID: \`${bundle.characterId}\`\n- Model: \`${bundle.pawConfig.agent_config.model_provider}/${bundle.pawConfig.agent_config.model_name}\`\n- Connectors: ${bundle.pawConfig.mcp_grants.filter((g) => g.enabled).map((g) => `\`${g.server_id}\``).join(", ") || "なし"}`,
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CreatedPrResult | null>(null);

  if (!open) return null;

  const hasValidationError = Boolean(idError) || validationIssues.length > 0;
  const hasToken = Boolean(githubConfig.token.trim());

  const handleSubmit = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const created = await createCharacterPullRequest({
        config: githubConfig,
        baseBranch,
        bundle,
        prTitle: title.trim(),
        prBody: body.trim(),
        isNewCharacter,
      });
      setResult(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : "PR の作成に失敗しました");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <GitPullRequest className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">GitHub に Pull Request を作成</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {result ? (
            <div className="space-y-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="text-sm font-semibold text-emerald-900">
                Pull Request #{result.prNumber} を作成しました！
              </div>
              <div className="text-xs text-emerald-800">
                ブランチ: <code className="rounded bg-white px-1.5 py-0.5 font-mono">{result.branchName}</code>
              </div>
              <a
                href={result.prUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
              >
                GitHub で PR を開く
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          ) : (
            <>
              {!hasToken && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <span>PR を作成するには GitHub Token (PAT) の設定が必要です。</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenGitHubSettings();
                    }}
                    className="shrink-0 rounded-lg bg-amber-700 px-3 py-1.5 font-semibold text-white hover:bg-amber-800"
                  >
                    Token を設定
                  </button>
                </div>
              )}

              {hasValidationError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <div className="font-semibold">スキーマ検証エラーがあります（修正してからPRを作成してください）:</div>
                  <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                    {idError && <li>character_id: {idError}</li>}
                    {validationIssues.slice(0, 5).map((issue, idx) => (
                      <li key={idx}>
                        <code>{issue.path}</code>: {issue.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <div className="font-medium text-slate-800">コミット対象ファイル:</div>
                <ul className="mt-1 list-disc space-y-0.5 pl-4 font-mono">
                  <li>production/{bundle.characterId}/character_core.json</li>
                  <li>production/{bundle.characterId}/paw_config.json</li>
                  {bundle.dialogueExamples.length > 0 && (
                    <li>production/{bundle.characterId}/dialogue_examples.jsonl</li>
                  )}
                  {bundle.avatarUpload && (
                    <li>production/{bundle.characterId}/{bundle.avatarUpload.filename}</li>
                  )}
                </ul>
              </div>

              <Field label="マージ先ブランチ (base)">
                <select
                  className={inputClass}
                  value={baseBranch}
                  onChange={(e) => setBaseBranch(e.target.value)}
                >
                  {branches.map((b) => (
                    <option key={b.name} value={b.name}>
                      {b.name}
                      {b.isDefaultSuggested ? " (推奨: 開発中リリース)" : ""}
                    </option>
                  ))}
                </select>
              </Field>

              <Field label="PR タイトル" required>
                <input
                  type="text"
                  className={inputClass}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </Field>

              <Field label="PR 説明">
                <textarea
                  rows={4}
                  className={textareaClass}
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                />
              </Field>

              {error && (
                <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  {error}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            閉じる
          </button>
          {!result && (
            <button
              type="button"
              disabled={submitting || !hasToken || hasValidationError || !title.trim()}
              onClick={() => void handleSubmit()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              <GitPullRequest className="h-3.5 w-3.5" />
              {submitting ? "作成中..." : "PR を作成する"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
