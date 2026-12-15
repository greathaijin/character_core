import { Plus, Trash2 } from "lucide-react";
import type { CharacterCoreV1, StrengthLevel } from "../types";
import { Field, SectionCard, inputClass, textareaClass } from "./FormPrimitives";

export function PersonalityForm({
  personality,
  onChange,
}: {
  personality: CharacterCoreV1["personality"];
  onChange: (next: CharacterCoreV1["personality"]) => void;
}) {
  const {
    temperament,
    values,
    cognitive_style,
    emotional_style,
    internal_tensions = [],
  } = personality;

  return (
    <div className="space-y-5">
      <SectionCard
        title="気質 (personality.temperament)"
        description="状況をまたいで安定して現れる基本的な反応傾向（1〜6件）"
        action={
          temperament.length < 6 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...personality,
                  temperament: [
                    ...temperament,
                    { trait: "new_trait", description: "", expression: "", strength: "medium" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              気質を追加
            </button>
          )
        }
      >
        <div className="space-y-4">
          {temperament.map((item, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <Field label="識別子 (trait)" required hint="^[a-z][a-z0-9_]*$">
                    <input
                      type="text"
                      className={`${inputClass} font-mono`}
                      value={item.trait}
                      onChange={(e) => {
                        const next = [...temperament];
                        next[idx] = { ...item, trait: e.target.value };
                        onChange({ ...personality, temperament: next });
                      }}
                    />
                  </Field>
                  <Field label="強さ (strength)" required>
                    <select
                      className={inputClass}
                      value={item.strength}
                      onChange={(e) => {
                        const next = [...temperament];
                        next[idx] = { ...item, strength: e.target.value as StrengthLevel };
                        onChange({ ...personality, temperament: next });
                      }}
                    >
                      <option value="low">low</option>
                      <option value="medium">medium</option>
                      <option value="high">high</option>
                    </select>
                  </Field>
                </div>
                <button
                  type="button"
                  disabled={temperament.length <= 1}
                  onClick={() =>
                    onChange({
                      ...personality,
                      temperament: temperament.filter((_, i) => i !== idx),
                    })
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Field label="説明 (description)" required>
                <input
                  type="text"
                  className={inputClass}
                  value={item.description}
                  maxLength={300}
                  onChange={(e) => {
                    const next = [...temperament];
                    next[idx] = { ...item, description: e.target.value };
                    onChange({ ...personality, temperament: next });
                  }}
                />
              </Field>
              <Field label="表れ方 (expression)" required>
                <textarea
                  rows={2}
                  className={textareaClass}
                  value={item.expression}
                  maxLength={400}
                  onChange={(e) => {
                    const next = [...temperament];
                    next[idx] = { ...item, expression: e.target.value };
                    onChange({ ...personality, temperament: next });
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="価値観 (personality.values)"
        description="何を良い・重要・守るべきと考えるかの恒常的な判断基準（1〜5件）"
        action={
          values.length < 5 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...personality,
                  values: [
                    ...values,
                    { value: "new_value", description: "", implication: "", priority: "medium" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              価値観を追加
            </button>
          )
        }
      >
        <div className="space-y-4">
          {values.map((item, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <Field label="識別子 (value)" required hint="^[a-z][a-z0-9_]*$">
                    <input
                      type="text"
                      className={`${inputClass} font-mono`}
                      value={item.value}
                      onChange={(e) => {
                        const next = [...values];
                        next[idx] = { ...item, value: e.target.value };
                        onChange({ ...personality, values: next });
                      }}
                    />
                  </Field>
                  <Field label="優先度 (priority)" required>
                    <select
                      className={inputClass}
                      value={item.priority}
                      onChange={(e) => {
                        const next = [...values];
                        next[idx] = { ...item, priority: e.target.value as StrengthLevel };
                        onChange({ ...personality, values: next });
                      }}
                    >
                      <option value="low">low</option>
                      <option value="medium">medium</option>
                      <option value="high">high</option>
                    </select>
                  </Field>
                </div>
                <button
                  type="button"
                  disabled={values.length <= 1}
                  onClick={() =>
                    onChange({
                      ...personality,
                      values: values.filter((_, i) => i !== idx),
                    })
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Field label="説明 (description)" required>
                <input
                  type="text"
                  className={inputClass}
                  value={item.description}
                  maxLength={300}
                  onChange={(e) => {
                    const next = [...values];
                    next[idx] = { ...item, description: e.target.value };
                    onChange({ ...personality, values: next });
                  }}
                />
              </Field>
              <Field label="行動への影響 (implication)" required>
                <textarea
                  rows={2}
                  className={textareaClass}
                  value={item.implication}
                  maxLength={400}
                  onChange={(e) => {
                    const next = [...values];
                    next[idx] = { ...item, implication: e.target.value };
                    onChange({ ...personality, values: next });
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="思考傾向 (personality.cognitive_style)"
        description="情報をどのように捉え、推論・判断するか（1〜5件）"
        action={
          cognitive_style.length < 5 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...personality,
                  cognitive_style: [
                    ...cognitive_style,
                    { pattern: "new_pattern", description: "", application: "", strength: "medium" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              思考傾向を追加
            </button>
          )
        }
      >
        <div className="space-y-4">
          {cognitive_style.map((item, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="grid flex-1 gap-3 sm:grid-cols-2">
                  <Field label="識別子 (pattern)" required hint="^[a-z][a-z0-9_]*$">
                    <input
                      type="text"
                      className={`${inputClass} font-mono`}
                      value={item.pattern}
                      onChange={(e) => {
                        const next = [...cognitive_style];
                        next[idx] = { ...item, pattern: e.target.value };
                        onChange({ ...personality, cognitive_style: next });
                      }}
                    />
                  </Field>
                  <Field label="強さ (strength)" required>
                    <select
                      className={inputClass}
                      value={item.strength}
                      onChange={(e) => {
                        const next = [...cognitive_style];
                        next[idx] = { ...item, strength: e.target.value as StrengthLevel };
                        onChange({ ...personality, cognitive_style: next });
                      }}
                    >
                      <option value="low">low</option>
                      <option value="medium">medium</option>
                      <option value="high">high</option>
                    </select>
                  </Field>
                </div>
                <button
                  type="button"
                  disabled={cognitive_style.length <= 1}
                  onClick={() =>
                    onChange({
                      ...personality,
                      cognitive_style: cognitive_style.filter((_, i) => i !== idx),
                    })
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Field label="説明 (description)" required>
                <input
                  type="text"
                  className={inputClass}
                  value={item.description}
                  maxLength={300}
                  onChange={(e) => {
                    const next = [...cognitive_style];
                    next[idx] = { ...item, description: e.target.value };
                    onChange({ ...personality, cognitive_style: next });
                  }}
                />
              </Field>
              <Field label="適用例 (application)" required>
                <textarea
                  rows={2}
                  className={textareaClass}
                  value={item.application}
                  maxLength={400}
                  onChange={(e) => {
                    const next = [...cognitive_style];
                    next[idx] = { ...item, application: e.target.value };
                    onChange({ ...personality, cognitive_style: next });
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="感情スタイル (personality.emotional_style)"
        description="感情をどう受け止め、表現しやすいかという恒常的傾向（1〜6件）"
        action={
          emotional_style.length < 6 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...personality,
                  emotional_style: [...emotional_style, { pattern: "new_style", description: "" }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              感情スタイルを追加
            </button>
          )
        }
      >
        <div className="space-y-3">
          {emotional_style.map((item, idx) => (
            <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1">
                  <Field label="識別子 (pattern)" required hint="^[a-z][a-z0-9_]*$">
                    <input
                      type="text"
                      className={`${inputClass} font-mono`}
                      value={item.pattern}
                      onChange={(e) => {
                        const next = [...emotional_style];
                        next[idx] = { ...item, pattern: e.target.value };
                        onChange({ ...personality, emotional_style: next });
                      }}
                    />
                  </Field>
                </div>
                <button
                  type="button"
                  disabled={emotional_style.length <= 1}
                  onClick={() =>
                    onChange({
                      ...personality,
                      emotional_style: emotional_style.filter((_, i) => i !== idx),
                    })
                  }
                  className="mt-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <Field label="説明 (description)" required>
                <textarea
                  rows={2}
                  className={textareaClass}
                  value={item.description}
                  maxLength={400}
                  onChange={(e) => {
                    const next = [...emotional_style];
                    next[idx] = { ...item, description: e.target.value };
                    onChange({ ...personality, emotional_style: next });
                  }}
                />
              </Field>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="内面的葛藤・ズレ (personality.internal_tensions)"
        description="任意・最大3件。性格要素同士の競合や自己認識とのズレ"
        action={
          internal_tensions.length < 3 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...personality,
                  internal_tensions: [
                    ...internal_tensions,
                    { tension: "new_tension", side_a: "", side_b: "", resolution: "" },
                  ],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              葛藤を追加
            </button>
          )
        }
      >
        {internal_tensions.length === 0 ? (
          <p className="text-xs text-slate-400">設定されていません（省略可能）。</p>
        ) : (
          <div className="space-y-4">
            {internal_tensions.map((item, idx) => (
              <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1">
                    <Field label="識別子 (tension)" required hint="^[a-z][a-z0-9_]*$">
                      <input
                        type="text"
                        className={`${inputClass} font-mono`}
                        value={item.tension}
                        onChange={(e) => {
                          const next = [...internal_tensions];
                          next[idx] = { ...item, tension: e.target.value };
                          onChange({ ...personality, internal_tensions: next });
                        }}
                      />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...personality,
                        internal_tensions: internal_tensions.filter((_, i) => i !== idx),
                      })
                    }
                    className="mt-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <Field label="側面 A (side_a)" required>
                    <textarea
                      rows={2}
                      className={textareaClass}
                      value={item.side_a}
                      maxLength={350}
                      onChange={(e) => {
                        const next = [...internal_tensions];
                        next[idx] = { ...item, side_a: e.target.value };
                        onChange({ ...personality, internal_tensions: next });
                      }}
                    />
                  </Field>
                  <Field label="側面 B (side_b)" required>
                    <textarea
                      rows={2}
                      className={textareaClass}
                      value={item.side_b}
                      maxLength={350}
                      onChange={(e) => {
                        const next = [...internal_tensions];
                        next[idx] = { ...item, side_b: e.target.value };
                        onChange({ ...personality, internal_tensions: next });
                      }}
                    />
                  </Field>
                </div>
                <Field label="折り合いの付け方 (resolution)" required>
                  <textarea
                    rows={2}
                    className={textareaClass}
                    value={item.resolution}
                    maxLength={500}
                    onChange={(e) => {
                      const next = [...internal_tensions];
                      next[idx] = { ...item, resolution: e.target.value };
                      onChange({ ...personality, internal_tensions: next });
                    }}
                  />
                </Field>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
