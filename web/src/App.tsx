import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  Download,
  GitPullRequest,
  KeyRound,
  MessageSquareText,
  Plus,
  RefreshCw,
  Sliders,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import type { CharacterBundle, CharacterCoreV1 } from "./types";
import {
  createDefaultCharacterCore,
  createDefaultPawConfig,
  normalizeCharacterCore,
  validateCharacterCore,
  validateCharacterId,
} from "./lib/schema";
import {
  DEFAULT_GITHUB_CONFIG,
  buildRepoRawUrl,
  listProductionCharacters,
  listTargetBranches,
  loadCharacterBundle,
  type BranchChoice,
  type GitHubConfig,
} from "./lib/github";
import { IdentityForm } from "./components/IdentityForm";
import { PersonalityForm } from "./components/PersonalityForm";
import { SpeechAndConstraintsForm } from "./components/SpeechAndConstraintsForm";
import { DialogueExamplesForm } from "./components/DialogueExamplesForm";
import { PawSettingsForm } from "./components/PawSettingsForm";
import { GitHubSettingsModal } from "./components/GitHubSettingsModal";
import { PrModal } from "./components/PrModal";

type EditorTab = "identity" | "personality" | "speech" | "examples" | "paw" | "json";

const STORAGE_KEY_GH = "character_core_ui_gh_config";

function loadSavedGitHubConfig(): GitHubConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_GH);
    if (!raw) return DEFAULT_GITHUB_CONFIG;
    return { ...DEFAULT_GITHUB_CONFIG, ...(JSON.parse(raw) as Partial<GitHubConfig>) };
  } catch {
    return DEFAULT_GITHUB_CONFIG;
  }
}

export function App() {
  const [ghConfig, setGhConfig] = useState<GitHubConfig>(() => loadSavedGitHubConfig());
  const [branches, setBranches] = useState<BranchChoice[]>([
    { name: "main", isDefaultSuggested: true },
  ]);
  const [selectedRef, setSelectedRef] = useState("main");
  const [characterIds, setCharacterIds] = useState<string[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingChar, setLoadingChar] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);

  const [isNewCharacter, setIsNewCharacter] = useState(true);
  const [bundle, setBundle] = useState<CharacterBundle>(() => ({
    characterId: "new_character",
    core: createDefaultCharacterCore(),
    dialogueExamples: [],
    pawConfig: createDefaultPawConfig(),
    avatarUpload: null,
  }));

  const [activeTab, setActiveTab] = useState<EditorTab>("identity");
  const [ghModalOpen, setGhModalOpen] = useState(false);
  const [prModalOpen, setPrModalOpen] = useState(false);

  const refreshRepo = async (cfg: GitHubConfig, preferredRef?: string) => {
    setLoadingList(true);
    setRepoError(null);
    try {
      const branchList = await listTargetBranches(cfg);
      setBranches(branchList);
      const suggested =
        preferredRef ??
        branchList.find((b) => b.isDefaultSuggested)?.name ??
        "main";
      setSelectedRef(suggested);
      const chars = await listProductionCharacters(cfg, suggested);
      setCharacterIds(chars);
      if (chars.length > 0 && isNewCharacter && bundle.characterId === "new_character") {
        await handleSelectCharacter(chars[0], cfg, suggested);
      }
    } catch (err) {
      setRepoError(
        err instanceof Error ? err.message : "リポジトリの読み込みに失敗しました",
      );
    } finally {
      setLoadingList(false);
    }
  };

  useEffect(() => {
    void refreshRepo(ghConfig);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCharacter = async (
    id: string,
    cfg: GitHubConfig = ghConfig,
    ref: string = selectedRef,
  ) => {
    setLoadingChar(true);
    setRepoError(null);
    try {
      const loaded = await loadCharacterBundle(cfg, id, ref);
      setBundle(loaded);
      setIsNewCharacter(false);
    } catch (err) {
      setRepoError(
        err instanceof Error ? err.message : `${id} の読み込みに失敗しました`,
      );
    } finally {
      setLoadingChar(false);
    }
  };

  const handleCreateNew = () => {
    setIsNewCharacter(true);
    setBundle({
      characterId: "",
      core: createDefaultCharacterCore(),
      dialogueExamples: [],
      pawConfig: createDefaultPawConfig(),
      avatarUpload: null,
    });
    setActiveTab("identity");
  };

  const normalizedCore = useMemo(
    () => normalizeCharacterCore(bundle.core),
    [bundle.core],
  );
  const validationIssues = useMemo(
    () => validateCharacterCore(normalizedCore),
    [normalizedCore],
  );
  const idError = useMemo(
    () => validateCharacterId(bundle.characterId),
    [bundle.characterId],
  );

  const avatarPreviewUrl = useMemo(() => {
    if (bundle.avatarUpload?.previewUrl) return bundle.avatarUpload.previewUrl;
    const { avatar } = bundle.pawConfig;
    if (avatar.source === "url" && avatar.url) return avatar.url;
    if (avatar.source === "repo" && avatar.path && !isNewCharacter) {
      return buildRepoRawUrl(
        ghConfig,
        selectedRef,
        `production/${bundle.characterId}/${avatar.path}`,
      );
    }
    return null;
  }, [bundle, ghConfig, selectedRef, isNewCharacter]);

  const handleDownloadJson = () => {
    const content = JSON.stringify(normalizedCore, null, 2) + "\n";
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${bundle.characterId || "character"}_core.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const updateCore = (patch: Partial<CharacterCoreV1>) => {
    setBundle((prev) => ({ ...prev, core: { ...prev.core, ...patch } }));
  };

  const tabs: Array<{ id: EditorTab; label: string; icon: typeof UserCheck }> = [
    { id: "identity", label: "Identity", icon: UserCheck },
    { id: "personality", label: "Personality", icon: Sparkles },
    { id: "speech", label: "Speech & Rules", icon: MessageSquareText },
    { id: "examples", label: `会話例 (${bundle.dialogueExamples.length})`, icon: Users },
    { id: "paw", label: "PAW 設定", icon: Sliders },
    { id: "json", label: "JSON 確認", icon: Code2 },
  ];

  const isValid = !idError && validationIssues.length === 0;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      {/* Sidebar */}
      <aside className="w-full shrink-0 border-b border-slate-200 bg-white lg:w-72 lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3.5">
          <div>
            <h1 className="text-sm font-bold text-slate-900">Character Core Studio</h1>
            <p className="text-[11px] text-slate-500">
              {ghConfig.owner}/{ghConfig.repo}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setGhModalOpen(true)}
            title="GitHub 接続設定"
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium ${
              ghConfig.token
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-amber-50 text-amber-800 ring-1 ring-amber-200"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" />
            {ghConfig.token ? "Token済" : "Token未設定"}
          </button>
        </div>

        <div className="space-y-4 p-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs font-medium text-slate-600">
              <span>参照ブランチ</span>
              <button
                type="button"
                onClick={() => void refreshRepo(ghConfig, selectedRef)}
                className="inline-flex items-center gap-1 text-indigo-600 hover:text-indigo-800"
              >
                <RefreshCw className={`h-3 w-3 ${loadingList ? "animate-spin" : ""}`} />
                再読込
              </button>
            </div>
            <select
              className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800"
              value={selectedRef}
              onChange={(e) => {
                const nextRef = e.target.value;
                setSelectedRef(nextRef);
                void listProductionCharacters(ghConfig, nextRef)
                  .then(setCharacterIds)
                  .catch((err) =>
                    setRepoError(err instanceof Error ? err.message : "取得失敗"),
                  );
              }}
            >
              {branches.map((b) => (
                <option key={b.name} value={b.name}>
                  {b.name}
                  {b.isDefaultSuggested ? " ★" : ""}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleCreateNew}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
          >
            <Plus className="h-4 w-4" />
            新規キャラクターを作成
          </button>

          {repoError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700">
              {repoError}
            </div>
          )}

          <div className="space-y-1.5">
            <div className="text-xs font-semibold text-slate-500">
              本番キャラクター (production/)
            </div>
            {characterIds.length === 0 ? (
              <p className="text-xs text-slate-400">
                {loadingList ? "読み込み中..." : "キャラクターがありません"}
              </p>
            ) : (
              <div className="space-y-1">
                {characterIds.map((id) => {
                  const selected = !isNewCharacter && bundle.characterId === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => void handleSelectCharacter(id)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                        selected
                          ? "bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200"
                          : "text-slate-700 hover:bg-slate-100"
                      }`}
                    >
                      <span className="font-mono">{id}</span>
                      {selected && <span className="text-[10px]">編集中</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 px-5 py-3 backdrop-blur">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl text-sm font-bold text-white"
                style={{ backgroundColor: bundle.pawConfig.avatar.accent_color || "#6366f1" }}
              >
                {avatarPreviewUrl ? (
                  <img src={avatarPreviewUrl} alt="" className="h-full w-full object-cover" />
                ) : (
                  (bundle.core.identity.name.canonical || bundle.characterId || "?").slice(0, 1)
                )}
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  {isNewCharacter ? (
                    <input
                      type="text"
                      className="rounded-md border border-slate-300 px-2 py-0.5 font-mono text-sm font-semibold text-slate-900 focus:border-indigo-500 focus:outline-none"
                      placeholder="character_id (英小文字・数字・_-)"
                      value={bundle.characterId}
                      onChange={(e) =>
                        setBundle((prev) => ({
                          ...prev,
                          characterId: e.target.value.toLowerCase(),
                        }))
                      }
                    />
                  ) : (
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {bundle.characterId}
                    </span>
                  )}
                  <span className="text-sm font-medium text-slate-600">
                    {bundle.core.identity.name.canonical || "(名称未設定)"}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs">
                  {isValid ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Character Core v1 スキーマ検証 OK
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-rose-600">
                      <AlertCircle className="h-3.5 w-3.5" />
                      検証エラー {(idError ? 1 : 0) + validationIssues.length} 件
                    </span>
                  )}
                  {loadingChar && <span className="text-slate-400">読み込み中...</span>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <Download className="h-3.5 w-3.5" />
                JSON保存
              </button>
              <button
                type="button"
                onClick={() => setPrModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-indigo-700"
              >
                <GitPullRequest className="h-3.5 w-3.5" />
                PR を作成…
              </button>
            </div>
          </div>

          {/* Tabs */}
          <nav className="mt-3 flex gap-1 overflow-x-auto pb-0.5">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    active
                      ? "bg-slate-900 text-white"
                      : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Validation Banner */}
        {!isValid && (
          <div className="mx-5 mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <div className="font-semibold">入力内容を確認してください:</div>
            <ul className="mt-1 list-disc space-y-0.5 pl-4">
              {idError && <li>character_id: {idError}</li>}
              {validationIssues.slice(0, 6).map((issue, idx) => (
                <li key={idx}>
                  <code className="font-mono">{issue.path}</code>: {issue.message}
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Editor Body */}
        <div className="mx-auto w-full max-w-5xl flex-1 p-5">
          {activeTab === "identity" && (
            <IdentityForm
              identity={bundle.core.identity}
              onChange={(identity) => updateCore({ identity })}
            />
          )}
          {activeTab === "personality" && (
            <PersonalityForm
              personality={bundle.core.personality}
              onChange={(personality) => updateCore({ personality })}
            />
          )}
          {activeTab === "speech" && (
            <SpeechAndConstraintsForm
              speech={bundle.core.speech}
              constraints={bundle.core.constraints}
              onSpeechChange={(speech) => updateCore({ speech })}
              onConstraintsChange={(constraints) => updateCore({ constraints })}
            />
          )}
          {activeTab === "examples" && (
            <DialogueExamplesForm
              examples={bundle.dialogueExamples}
              onChange={(dialogueExamples) =>
                setBundle((prev) => ({ ...prev, dialogueExamples }))
              }
            />
          )}
          {activeTab === "paw" && (
            <PawSettingsForm
              pawConfig={bundle.pawConfig}
              displayName={bundle.core.identity.name.canonical || bundle.characterId}
              avatarPreviewUrl={avatarPreviewUrl}
              onChange={(pawConfig) => setBundle((prev) => ({ ...prev, pawConfig }))}
              onAvatarFileSelected={(avatarUpload) =>
                setBundle((prev) => ({ ...prev, avatarUpload }))
              }
            />
          )}
          {activeTab === "json" && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">
                  production/{bundle.characterId || "<id>"}/character_core.json
                </h3>
                <pre className="max-h-96 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">
                  {JSON.stringify(normalizedCore, null, 2)}
                </pre>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <h3 className="mb-2 text-sm font-semibold text-slate-900">
                  production/{bundle.characterId || "<id>"}/paw_config.json
                </h3>
                <pre className="max-h-80 overflow-auto rounded-lg bg-slate-900 p-4 font-mono text-xs text-slate-100">
                  {JSON.stringify(bundle.pawConfig, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      </main>

      <GitHubSettingsModal
        open={ghModalOpen}
        onClose={() => setGhModalOpen(false)}
        config={ghConfig}
        onSave={(next, persist) => {
          setGhConfig(next);
          if (persist) {
            localStorage.setItem(STORAGE_KEY_GH, JSON.stringify(next));
          } else {
            localStorage.removeItem(STORAGE_KEY_GH);
          }
          void refreshRepo(next, selectedRef);
        }}
      />

      <PrModal
        open={prModalOpen}
        onClose={() => setPrModalOpen(false)}
        githubConfig={ghConfig}
        branches={branches}
        defaultBaseBranch={selectedRef}
        bundle={{ ...bundle, core: normalizedCore }}
        isNewCharacter={isNewCharacter}
        validationIssues={validationIssues}
        idError={idError}
        onOpenGitHubSettings={() => setGhModalOpen(true)}
      />
    </div>
  );
}

export default App;
