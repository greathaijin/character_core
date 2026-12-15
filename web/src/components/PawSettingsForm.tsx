import { useMemo, useState } from "react";
import { ImagePlus, Plug, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import type {
  AutonomyLevel,
  CharacterBundle,
  CharacterStatus,
  FilesystemMode,
  PawCharacterConfig,
  TerminalMode,
  TrustLevel,
} from "../types";
import {
  FALLBACK_MODELS,
  KNOWN_CONNECTOR_PRESETS,
  KNOWN_EXTRA_TOOLSETS,
  MODEL_PROVIDERS,
  fetchLatestOpenRouterModels,
  type ModelOption,
} from "../lib/models";
import { Field, SectionCard, inputClass, textareaClass } from "./FormPrimitives";

export function PawSettingsForm({
  pawConfig,
  displayName,
  avatarPreviewUrl,
  onChange,
  onAvatarFileSelected,
}: {
  pawConfig: PawCharacterConfig;
  displayName: string;
  avatarPreviewUrl: string | null;
  onChange: (next: PawCharacterConfig) => void;
  onAvatarFileSelected: (upload: CharacterBundle["avatarUpload"]) => void;
}) {
  const [liveModels, setLiveModels] = useState<ModelOption[] | null>(null);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [modelFetchError, setModelFetchError] = useState<string | null>(null);
  const [modelSearch, setModelSearch] = useState("");
  const [customServerId, setCustomServerId] = useState("");
  const [customToolset, setCustomToolset] = useState("");

  const { agent_config, avatar, mcp_grants } = pawConfig;

  const availableModels = useMemo(() => {
    const base =
      agent_config.model_provider === "openrouter" && liveModels
        ? liveModels
        : FALLBACK_MODELS[agent_config.model_provider] ?? [];
    const q = modelSearch.trim().toLowerCase();
    const filtered = q
      ? base.filter(
          (m) =>
            m.id.toLowerCase().includes(q) || m.name.toLowerCase().includes(q),
        )
      : base;
    // Keep currently selected model in the dropdown even if filtered or custom
    if (
      agent_config.model_name &&
      !filtered.some((m) => m.id === agent_config.model_name)
    ) {
      return [
        {
          id: agent_config.model_name,
          name: `${agent_config.model_name} (現在の設定)`,
          provider: agent_config.model_provider,
        },
        ...filtered,
      ];
    }
    return filtered;
  }, [agent_config.model_provider, agent_config.model_name, liveModels, modelSearch]);

  const handleFetchLatestModels = async () => {
    setFetchingModels(true);
    setModelFetchError(null);
    try {
      const list = await fetchLatestOpenRouterModels();
      setLiveModels(list);
    } catch (err) {
      setModelFetchError(
        err instanceof Error ? err.message : "最新モデルの取得に失敗しました",
      );
    } finally {
      setFetchingModels(false);
    }
  };

  const handleFileChange = (file: File | undefined) => {
    if (!file) return;
    const extMatch = file.name.toLowerCase().match(/\.(png|jpe?g|webp|gif|svg)$/);
    const ext = extMatch ? extMatch[1] : "png";
    const filename = `avatar.${ext}`;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64 = result.includes(",") ? result.split(",")[1] : result;
      onAvatarFileSelected({
        filename,
        base64,
        mimeType: file.type || "image/png",
        previewUrl: result,
      });
      onChange({
        ...pawConfig,
        avatar: {
          ...avatar,
          source: "repo",
          path: filename,
        },
      });
    };
    reader.readAsDataURL(file);
  };

  const addConnectorGrant = (serverId: string) => {
    const clean = serverId.trim().toLowerCase();
    if (!clean) return;
    if (mcp_grants.some((g) => g.server_id === clean)) return;
    onChange({
      ...pawConfig,
      mcp_grants: [
        ...mcp_grants,
        {
          server_id: clean,
          enabled: true,
          allowed_tools: [],
          trust_override: null,
        },
      ],
    });
  };

  const toggleToolset = (toolset: string) => {
    const current = agent_config.extra_toolsets;
    const next = current.includes(toolset)
      ? current.filter((t) => t !== toolset)
      : [...current, toolset];
    onChange({
      ...pawConfig,
      agent_config: { ...agent_config, extra_toolsets: next },
    });
  };

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-indigo-200 bg-indigo-50/60 px-4 py-3 text-xs text-indigo-900">
        ここで設定した内容は <code className="rounded bg-white px-1.5 py-0.5 font-mono">paw_config.json</code>（およびアップロードしたアイコン画像）として保存され、Personal_Agents_World 側で追従して読み込まれます。
      </div>

      {/* アイコン & 基本設定 */}
      <SectionCard
        title="アイコンと表示設定"
        description="PAW ワークスペース上でのアバター画像、テーマカラー、公開ステータス"
      >
        <div className="flex flex-wrap items-center gap-5">
          <div
            className="flex h-20 w-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl text-2xl font-bold text-white shadow-sm"
            style={{ backgroundColor: avatar.accent_color || "#6366f1" }}
          >
            {avatarPreviewUrl ? (
              <img
                src={avatarPreviewUrl}
                alt={displayName || "avatar"}
                className="h-full w-full object-cover"
              />
            ) : (
              (displayName || "?").slice(0, 1)
            )}
          </div>

          <div className="grid flex-1 gap-4 sm:grid-cols-3">
            <Field label="ステータス (status)">
              <select
                className={inputClass}
                value={pawConfig.status}
                onChange={(e) =>
                  onChange({ ...pawConfig, status: e.target.value as CharacterStatus })
                }
              >
                <option value="active">active（有効）</option>
                <option value="draft">draft（下書き）</option>
                <option value="archived">archived（アーカイブ）</option>
              </select>
            </Field>

            <Field label="アクセントカラー">
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={avatar.accent_color || "#6366f1"}
                  onChange={(e) =>
                    onChange({
                      ...pawConfig,
                      avatar: { ...avatar, accent_color: e.target.value },
                    })
                  }
                  className="h-9 w-12 cursor-pointer rounded border border-slate-300 bg-white p-0.5"
                />
                <input
                  type="text"
                  className={`${inputClass} font-mono`}
                  value={avatar.accent_color}
                  pattern="^#[0-9a-fA-F]{6}$"
                  onChange={(e) =>
                    onChange({
                      ...pawConfig,
                      avatar: { ...avatar, accent_color: e.target.value },
                    })
                  }
                />
              </div>
            </Field>

            <Field label="アイコンソース">
              <select
                className={inputClass}
                value={avatar.source}
                onChange={(e) => {
                  const source = e.target.value as PawCharacterConfig["avatar"]["source"];
                  if (source === "none") onAvatarFileSelected(null);
                  onChange({
                    ...pawConfig,
                    avatar: { ...avatar, source },
                  });
                }}
              >
                <option value="none">頭文字アイコン（画像なし）</option>
                <option value="repo">リポジトリに画像をアップロード</option>
                <option value="url">外部画像 URL を指定</option>
              </select>
            </Field>
          </div>
        </div>

        {avatar.source === "repo" && (
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 p-4">
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-medium text-slate-700 shadow-2xs ring-1 ring-slate-300 hover:bg-slate-50">
              <ImagePlus className="h-4 w-4 text-indigo-600" />
              画像ファイルを選択 (PNG / JPEG / WebP / SVG)
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
                className="hidden"
                onChange={(e) => handleFileChange(e.target.files?.[0])}
              />
            </label>
            <span className="text-xs text-slate-500">
              保存先: <code className="font-mono">{avatar.path || "avatar.png"}</code>
            </span>
          </div>
        )}

        {avatar.source === "url" && (
          <Field label="アイコン画像 URL (avatar.url)">
            <input
              type="url"
              className={inputClass}
              placeholder="https://example.com/avatar.png"
              value={avatar.url ?? ""}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  avatar: { ...avatar, url: e.target.value },
                })
              }
            />
          </Field>
        )}
      </SectionCard>

      {/* モデル設定 */}
      <SectionCard
        title="使用するモデルの設定"
        description="プロバイダとモデルを選択します。OpenRouter の最新モデル一覧を取得できます"
        action={
          <button
            type="button"
            disabled={fetchingModels}
            onClick={() => void handleFetchLatestModels()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${fetchingModels ? "animate-spin" : ""}`} />
            {fetchingModels ? "取得中..." : "最新モデルを取得 (OpenRouter)"}
          </button>
        }
      >
        {liveModels && (
          <p className="text-xs text-emerald-700">
            OpenRouter API から {liveModels.length} 件の最新モデルを取得しました（新しい順）。
          </p>
        )}
        {modelFetchError && (
          <p className="text-xs text-rose-600">取得エラー: {modelFetchError}</p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="モデルプロバイダ (model_provider)">
            <select
              className={inputClass}
              value={agent_config.model_provider}
              onChange={(e) => {
                const provider = e.target.value;
                const firstModel = FALLBACK_MODELS[provider]?.[0]?.id ?? agent_config.model_name;
                onChange({
                  ...pawConfig,
                  agent_config: {
                    ...agent_config,
                    model_provider: provider,
                    model_name: firstModel,
                  },
                });
              }}
            >
              {MODEL_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </Field>

          <Field label="モデル検索フィルタ">
            <input
              type="text"
              className={inputClass}
              placeholder="例: claude, gpt-6, gemini-4..."
              value={modelSearch}
              onChange={(e) => setModelSearch(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="モデル選択 (プルダウン)">
            <select
              className={inputClass}
              value={agent_config.model_name}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: { ...agent_config, model_name: e.target.value },
                })
              }
            >
              {availableModels.slice(0, 200).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name !== m.id ? `${m.name} (${m.id})` : m.id}
                </option>
              ))}
            </select>
          </Field>

          <Field label="モデル ID 直接入力 (カスタム指定可)">
            <input
              type="text"
              className={`${inputClass} font-mono`}
              value={agent_config.model_name}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: { ...agent_config, model_name: e.target.value },
                })
              }
            />
          </Field>
        </div>

        <div className="grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={agent_config.agent_enabled}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: { ...agent_config, agent_enabled: e.target.checked },
                })
              }
            />
            Hermes Agent 実行を有効にする (agent_enabled)
          </label>

          <Field label="自発発話・自律レベル (autonomy_level)">
            <select
              className={inputClass}
              value={agent_config.autonomy_level}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: {
                    ...agent_config,
                    autonomy_level: e.target.value as AutonomyLevel,
                  },
                })
              }
            >
              <option value="quiet">quiet（控えめ）</option>
              <option value="normal">normal（標準）</option>
              <option value="active">active（活発）</option>
            </select>
          </Field>
        </div>

        <Field label="追加システムプロンプト (system_prompt_extra)" hint="PAW 用に SOUL.md へ追記する指示">
          <textarea
            rows={3}
            className={textareaClass}
            value={agent_config.system_prompt_extra}
            onChange={(e) =>
              onChange({
                ...pawConfig,
                agent_config: { ...agent_config, system_prompt_extra: e.target.value },
              })
            }
          />
        </Field>
      </SectionCard>

      {/* 使用できるコネクタ設定 */}
      <SectionCard
        title="使用できるコネクタ設定 (MCP サーバー)"
        description="キャラクターに許可する外部サービス接続（PAW の mcp_grants に対応）"
      >
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-600">よく使うコネクタを追加:</div>
          <div className="flex flex-wrap gap-2">
            {KNOWN_CONNECTOR_PRESETS.map((preset) => {
              const alreadyAdded = mcp_grants.some((g) => g.server_id === preset.server_id);
              return (
                <button
                  key={preset.server_id}
                  type="button"
                  disabled={alreadyAdded}
                  onClick={() => addConnectorGrant(preset.server_id)}
                  title={preset.description}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-40"
                >
                  <Plug className="h-3 w-3" />
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            className={`${inputClass} max-w-xs font-mono`}
            placeholder="カスタム server_id (例: linear)"
            value={customServerId}
            onChange={(e) => setCustomServerId(e.target.value)}
          />
          <button
            type="button"
            onClick={() => {
              addConnectorGrant(customServerId);
              setCustomServerId("");
            }}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            追加
          </button>
        </div>

        {mcp_grants.length === 0 ? (
          <p className="text-xs text-slate-400">許可された MCP コネクタはありません。</p>
        ) : (
          <div className="space-y-3">
            {mcp_grants.map((grant, idx) => (
              <div
                key={grant.server_id}
                className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-3.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                      <input
                        type="checkbox"
                        checked={grant.enabled}
                        onChange={(e) => {
                          const next = [...mcp_grants];
                          next[idx] = { ...grant, enabled: e.target.checked };
                          onChange({ ...pawConfig, mcp_grants: next });
                        }}
                      />
                      <span className="font-mono">{grant.server_id}</span>
                    </label>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                      value={grant.trust_override ?? ""}
                      onChange={(e) => {
                        const val = e.target.value;
                        const next = [...mcp_grants];
                        next[idx] = {
                          ...grant,
                          trust_override: val ? (val as TrustLevel) : null,
                        };
                        onChange({ ...pawConfig, mcp_grants: next });
                      }}
                    >
                      <option value="">trust: カタログ既定</option>
                      <option value="untrusted">trust: untrusted（都度確認）</option>
                      <option value="full">trust: full（信頼済み）</option>
                    </select>
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...pawConfig,
                          mcp_grants: mcp_grants.filter((_, i) => i !== idx),
                        })
                      }
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <Field
                  label="許可ツール絞り込み (allowed_tools)"
                  hint="カンマ区切り。空欄の場合はこのサーバーの全ツールを許可"
                >
                  <input
                    type="text"
                    className={`${inputClass} font-mono`}
                    value={grant.allowed_tools.join(", ")}
                    placeholder="例: search_issues, get_issue"
                    onChange={(e) => {
                      const next = [...mcp_grants];
                      next[idx] = {
                        ...grant,
                        allowed_tools: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      onChange({ ...pawConfig, mcp_grants: next });
                    }}
                  />
                </Field>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      {/* 組み込みツールセット・実行権限 */}
      <SectionCard
        title="組み込みツールセットと実行権限"
        description="ローカルファイル・ターミナル・組み込みツールの利用許可"
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="ファイルシステム (filesystem_mode)">
            <select
              className={inputClass}
              value={agent_config.filesystem_mode}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: {
                    ...agent_config,
                    filesystem_mode: e.target.value as FilesystemMode,
                  },
                })
              }
            >
              <option value="off">off（無効）</option>
              <option value="readonly">readonly（読み取りのみ）</option>
              <option value="sandbox">sandbox（読み書き可）</option>
            </select>
          </Field>

          <Field label="ターミナル (terminal_mode)">
            <select
              className={inputClass}
              value={agent_config.terminal_mode}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: {
                    ...agent_config,
                    terminal_mode: e.target.value as TerminalMode,
                  },
                })
              }
            >
              <option value="off">off（無効）</option>
              <option value="approve_all">approve_all（毎回承認）</option>
              <option value="sandbox_auto">sandbox_auto（危険操作のみ承認）</option>
            </select>
          </Field>

          <Field label="ワークスペースサブディレクトリ">
            <input
              type="text"
              className={`${inputClass} font-mono`}
              placeholder="空欄で character_id"
              value={agent_config.workspace_subdir}
              onChange={(e) =>
                onChange({
                  ...pawConfig,
                  agent_config: { ...agent_config, workspace_subdir: e.target.value },
                })
              }
            />
          </Field>
        </div>

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
            <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
            追加ツールセット (extra_toolsets)
          </div>
          <div className="flex flex-wrap gap-3">
            {KNOWN_EXTRA_TOOLSETS.map((ts) => (
              <label key={ts.id} className="flex items-center gap-1.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={agent_config.extra_toolsets.includes(ts.id)}
                  onChange={() => toggleToolset(ts.id)}
                />
                {ts.label}
              </label>
            ))}
          </div>
          <div className="flex items-center gap-2 pt-1">
            <input
              type="text"
              className={`${inputClass} max-w-xs font-mono`}
              placeholder="その他のツールセット名"
              value={customToolset}
              onChange={(e) => setCustomToolset(e.target.value)}
            />
            <button
              type="button"
              onClick={() => {
                const clean = customToolset.trim();
                if (clean && !agent_config.extra_toolsets.includes(clean)) {
                  toggleToolset(clean);
                }
                setCustomToolset("");
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              追加
            </button>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
