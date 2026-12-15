import { Plus, Trash2 } from "lucide-react";
import type { DialogueExample } from "../types";
import { Field, SectionCard, inputClass, textareaClass } from "./FormPrimitives";

export function DialogueExamplesForm({
  examples,
  onChange,
}: {
  examples: DialogueExample[];
  onChange: (next: DialogueExample[]) => void;
}) {
  return (
    <SectionCard
      title="会話例 (dialogue_examples.jsonl)"
      description={`1行1JSON形式で保存されます（現在 ${examples.length} 件）`}
      action={
        <button
          type="button"
          onClick={() =>
            onChange([
              {
                id: `example-${examples.length + 1}`,
                tags: [],
                situation: "",
                user: "",
                reply: "",
                emotion: "neutral",
                familiarity: "any",
                keywords: [],
              },
              ...examples,
            ])
          }
          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-700"
        >
          <Plus className="h-3.5 w-3.5" />
          会話例を追加
        </button>
      }
    >
      {examples.length === 0 ? (
        <p className="text-xs text-slate-400">会話例はまだありません（省略可能）。</p>
      ) : (
        <div className="space-y-4">
          {examples.map((ex, idx) => (
            <div key={idx} className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-3">
                  <Field label="ID" required>
                    <input
                      type="text"
                      className={`${inputClass} font-mono`}
                      value={ex.id}
                      onChange={(e) => {
                        const next = [...examples];
                        next[idx] = { ...ex, id: e.target.value };
                        onChange(next);
                      }}
                    />
                  </Field>
                  <Field label="感情 (emotion)">
                    <input
                      type="text"
                      className={inputClass}
                      value={ex.emotion ?? ""}
                      onChange={(e) => {
                        const next = [...examples];
                        next[idx] = { ...ex, emotion: e.target.value };
                        onChange(next);
                      }}
                    />
                  </Field>
                  <Field label="親密度 (familiarity)">
                    <input
                      type="text"
                      className={inputClass}
                      value={ex.familiarity ?? ""}
                      placeholder="any / low / mid / high"
                      onChange={(e) => {
                        const next = [...examples];
                        next[idx] = { ...ex, familiarity: e.target.value };
                        onChange(next);
                      }}
                    />
                  </Field>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(examples.filter((_, i) => i !== idx))}
                  className="mt-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Field label="状況 (situation)">
                <input
                  type="text"
                  className={inputClass}
                  value={ex.situation}
                  onChange={(e) => {
                    const next = [...examples];
                    next[idx] = { ...ex, situation: e.target.value };
                    onChange(next);
                  }}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="ユーザー発話 (user)">
                  <textarea
                    rows={2}
                    className={textareaClass}
                    value={ex.user}
                    onChange={(e) => {
                      const next = [...examples];
                      next[idx] = { ...ex, user: e.target.value };
                      onChange(next);
                    }}
                  />
                </Field>
                <Field label="キャラクター返答 (reply)">
                  <textarea
                    rows={2}
                    className={textareaClass}
                    value={ex.reply}
                    onChange={(e) => {
                      const next = [...examples];
                      next[idx] = { ...ex, reply: e.target.value };
                      onChange(next);
                    }}
                  />
                </Field>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label="タグ (tags)" hint="カンマ区切り">
                  <input
                    type="text"
                    className={inputClass}
                    value={(ex.tags ?? []).join(", ")}
                    onChange={(e) => {
                      const next = [...examples];
                      next[idx] = {
                        ...ex,
                        tags: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      onChange(next);
                    }}
                  />
                </Field>
                <Field label="キーワード (keywords)" hint="カンマ区切り">
                  <input
                    type="text"
                    className={inputClass}
                    value={(ex.keywords ?? []).join(", ")}
                    onChange={(e) => {
                      const next = [...examples];
                      next[idx] = {
                        ...ex,
                        keywords: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      };
                      onChange(next);
                    }}
                  />
                </Field>
              </div>
            </div>
          ))}
        </div>
      )}
    </SectionCard>
  );
}
