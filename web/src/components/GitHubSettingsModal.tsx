import { useState } from "react";
import { KeyRound, X } from "lucide-react";
import type { GitHubConfig } from "../lib/github";
import { Field, inputClass } from "./FormPrimitives";

export function GitHubSettingsModal({
  open,
  onClose,
  config,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  config: GitHubConfig;
  onSave: (next: GitHubConfig, persistToken: boolean) => void;
}) {
  const [owner, setOwner] = useState(config.owner);
  const [repo, setRepo] = useState(config.repo);
  const [token, setToken] = useState(config.token);
  const [persistToken, setPersistToken] = useState(true);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4"
    >
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-bold text-slate-900">GitHub 接続設定</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Owner">
              <input
                type="text"
                className={inputClass}
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
              />
            </Field>
            <Field label="Repository">
              <input
                type="text"
                className={inputClass}
                value={repo}
                onChange={(e) => setRepo(e.target.value)}
              />
            </Field>
          </div>

          <Field
            label="Personal Access Token (Fine-grained PAT)"
            hint="対象リポジトリに対し Contents (Read and write) と Pull requests (Read and write) 権限を付与してください。トークンはブラウザ内のみで使用されます。"
          >
            <input
              type="password"
              className={`${inputClass} font-mono`}
              placeholder="github_pat_..."
              value={token}
              onChange={(e) => setToken(e.target.value)}
            />
          </Field>

          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={persistToken}
              onChange={(e) => setPersistToken(e.target.checked)}
            />
            このブラウザの localStorage にトークンを保存する
          </label>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            キャンセル
          </button>
          <button
            type="button"
            onClick={() => {
              onSave(
                { owner: owner.trim(), repo: repo.trim(), token: token.trim() },
                persistToken,
              );
              onClose();
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            保存
          </button>
        </div>
      </div>
    </div>
  );
}
