import { Plus, Trash2 } from "lucide-react";
import type { CharacterCoreV1, ExpressionFrequency } from "../types";
import {
  Field,
  Level04Slider,
  SectionCard,
  StringListEditor,
  inputClass,
  textareaClass,
} from "./FormPrimitives";

function suffixesToText(list: Array<string | null>): string {
  return list.map((s) => (s === null ? "(呼び捨て)" : s)).join(", ");
}

function textToSuffixes(raw: string): Array<string | null> {
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .map((s) => (s === "(呼び捨て)" || s === "null" ? null : s));
}

export function SpeechAndConstraintsForm({
  speech,
  constraints,
  onSpeechChange,
  onConstraintsChange,
}: {
  speech: CharacterCoreV1["speech"];
  constraints: CharacterCoreV1["constraints"];
  onSpeechChange: (next: CharacterCoreV1["speech"]) => void;
  onConstraintsChange: (next: CharacterCoreV1["constraints"]) => void;
}) {
  const rules = constraints?.rules ?? [];

  return (
    <div className="space-y-5">
      <SectionCard title="言語・方言 (speech.language)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="基本言語 (primary)" required hint="BCP 47形式推奨 (例: ja, en)">
            <input
              type="text"
              className={inputClass}
              value={speech.language.primary}
              onChange={(e) =>
                onSpeechChange({
                  ...speech,
                  language: { ...speech.language, primary: e.target.value },
                })
              }
            />
          </Field>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={speech.language.dialect !== null}
                onChange={(e) =>
                  onSpeechChange({
                    ...speech,
                    language: {
                      ...speech.language,
                      dialect: e.target.checked ? { name: "", strength: 2 } : null,
                    },
                  })
                }
              />
              方言・言語変種を使用する
            </label>
            {speech.language.dialect && (
              <div className="grid gap-2 sm:grid-cols-[1fr_100px]">
                <input
                  type="text"
                  className={inputClass}
                  placeholder="方言名"
                  value={speech.language.dialect.name}
                  onChange={(e) =>
                    onSpeechChange({
                      ...speech,
                      language: {
                        ...speech.language,
                        dialect: { ...speech.language.dialect!, name: e.target.value },
                      },
                    })
                  }
                />
                <input
                  type="number"
                  min={0}
                  max={4}
                  className={inputClass}
                  value={speech.language.dialect.strength}
                  onChange={(e) =>
                    onSpeechChange({
                      ...speech,
                      language: {
                        ...speech.language,
                        dialect: {
                          ...speech.language.dialect!,
                          strength: Math.min(4, Math.max(0, Number(e.target.value))),
                        },
                      },
                    })
                  }
                />
              </div>
            )}
          </div>
        </div>
      </SectionCard>

      <SectionCard title="自称・呼称 (speech.references)">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="一人称 (first_person)" required hint="最低1件">
            <StringListEditor
              items={speech.references.first_person}
              minItems={1}
              placeholder="例: 私"
              addLabel="一人称を追加"
              onChange={(first_person) =>
                onSpeechChange({
                  ...speech,
                  references: { ...speech.references, first_person },
                })
              }
            />
          </Field>
          <Field label="二人称 (second_person)" hint="名前呼びが基本なら空でも可">
            <StringListEditor
              items={speech.references.second_person}
              placeholder="例: あなた"
              addLabel="二人称を追加"
              onChange={(second_person) =>
                onSpeechChange({
                  ...speech,
                  references: { ...speech.references, second_person },
                })
              }
            />
          </Field>
        </div>

        <div className="grid gap-4 rounded-lg border border-slate-100 bg-slate-50/70 p-4 sm:grid-cols-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={speech.references.addressing.use_name_when_known}
              onChange={(e) =>
                onSpeechChange({
                  ...speech,
                  references: {
                    ...speech.references,
                    addressing: {
                      ...speech.references.addressing,
                      use_name_when_known: e.target.checked,
                    },
                  },
                })
              }
            />
            名前が既知なら名前呼びを優先
          </label>
          <Field label="標準の敬称 (default_name_suffix)" hint="空欄で接尾辞なし (null)">
            <input
              type="text"
              className={inputClass}
              value={speech.references.addressing.default_name_suffix ?? ""}
              placeholder="例: さん"
              onChange={(e) =>
                onSpeechChange({
                  ...speech,
                  references: {
                    ...speech.references,
                    addressing: {
                      ...speech.references.addressing,
                      default_name_suffix: e.target.value || null,
                    },
                  },
                })
              }
            />
          </Field>
          <Field
            label="許可される敬称 (allowed_suffixes)"
            hint="カンマ区切り。(呼び捨て) で null"
          >
            <input
              type="text"
              className={inputClass}
              value={suffixesToText(speech.references.addressing.allowed_suffixes)}
              onChange={(e) =>
                onSpeechChange({
                  ...speech,
                  references: {
                    ...speech.references,
                    addressing: {
                      ...speech.references.addressing,
                      allowed_suffixes: textToSuffixes(e.target.value),
                    },
                  },
                })
              }
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="話し方パラメータ (register / rhythm / lexicon / delivery)">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Level04Slider
            label="丁寧さ (politeness)"
            value={speech.register.politeness}
            lowLabel="タメ口"
            highLabel="非常に丁寧"
            onChange={(politeness) =>
              onSpeechChange({ ...speech, register: { ...speech.register, politeness } })
            }
          />
          <Level04Slider
            label="改まり度 (formality)"
            value={speech.register.formality}
            lowLabel="くだけた"
            highLabel="硬い"
            onChange={(formality) =>
              onSpeechChange({ ...speech, register: { ...speech.register, formality } })
            }
          />
          <Level04Slider
            label="一文の長さ (sentence_length)"
            value={speech.rhythm.sentence_length}
            lowLabel="短い"
            highLabel="長い"
            onChange={(sentence_length) =>
              onSpeechChange({ ...speech, rhythm: { ...speech.rhythm, sentence_length } })
            }
          />
          <Level04Slider
            label="文の複雑さ (complexity)"
            value={speech.rhythm.sentence_complexity}
            lowLabel="単純"
            highLabel="複雑"
            onChange={(sentence_complexity) =>
              onSpeechChange({ ...speech, rhythm: { ...speech.rhythm, sentence_complexity } })
            }
          />
          <Level04Slider
            label="断片発話 (fragment_frequency)"
            value={speech.rhythm.fragment_frequency}
            lowLabel="少ない"
            highLabel="多い"
            onChange={(fragment_frequency) =>
              onSpeechChange({ ...speech, rhythm: { ...speech.rhythm, fragment_frequency } })
            }
          />
          <Level04Slider
            label="語彙難度 (vocabulary_level)"
            value={speech.lexicon.vocabulary_level}
            lowLabel="平易"
            highLabel="高度"
            onChange={(vocabulary_level) =>
              onSpeechChange({ ...speech, lexicon: { ...speech.lexicon, vocabulary_level } })
            }
          />
          <Level04Slider
            label="直接性 (directness)"
            value={speech.delivery.directness}
            lowLabel="遠回し"
            highLabel="率直"
            onChange={(directness) =>
              onSpeechChange({ ...speech, delivery: { ...speech.delivery, directness } })
            }
          />
          <Level04Slider
            label="和らげ (softening)"
            value={speech.delivery.softening}
            lowLabel="そのまま"
            highLabel="柔らかく包む"
            onChange={(softening) =>
              onSpeechChange({ ...speech, delivery: { ...speech.delivery, softening } })
            }
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="選びやすい表現 (preferred_expressions)">
            <StringListEditor
              items={speech.lexicon.preferred_expressions}
              placeholder="例: 感覚的な擬音語を使う"
              addLabel="表現傾向を追加"
              onChange={(preferred_expressions) =>
                onSpeechChange({
                  ...speech,
                  lexicon: { ...speech.lexicon, preferred_expressions },
                })
              }
            />
          </Field>
          <Field label="避ける表現 (avoided_expressions)">
            <StringListEditor
              items={speech.lexicon.avoided_expressions}
              placeholder="例: AIアシスタント的な相槌"
              addLabel="避ける表現を追加"
              onChange={(avoided_expressions) =>
                onSpeechChange({
                  ...speech,
                  lexicon: { ...speech.lexicon, avoided_expressions },
                })
              }
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="表現パターン (speech.expression_patterns)"
        description="語尾、間投詞、反応、擬音語などの表現傾向"
        action={
          <button
            type="button"
            onClick={() =>
              onSpeechChange({
                ...speech,
                expression_patterns: [
                  ...speech.expression_patterns,
                  { type: "sentence_ending", pattern: [], frequency: "occasional", note: "" },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            パターンを追加
          </button>
        }
      >
        {speech.expression_patterns.length === 0 ? (
          <p className="text-xs text-slate-400">表現パターンはまだありません。</p>
        ) : (
          <div className="space-y-3">
            {speech.expression_patterns.map((ep, idx) => (
              <div key={idx} className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="grid flex-1 gap-3 sm:grid-cols-2">
                    <Field label="種別 (type)" required hint="例: sentence_ending, interjection">
                      <input
                        type="text"
                        className={inputClass}
                        value={ep.type}
                        onChange={(e) => {
                          const next = [...speech.expression_patterns];
                          next[idx] = { ...ep, type: e.target.value };
                          onSpeechChange({ ...speech, expression_patterns: next });
                        }}
                      />
                    </Field>
                    <Field label="頻度 (frequency)" required>
                      <select
                        className={inputClass}
                        value={ep.frequency}
                        onChange={(e) => {
                          const next = [...speech.expression_patterns];
                          next[idx] = {
                            ...ep,
                            frequency: e.target.value as ExpressionFrequency,
                          };
                          onSpeechChange({ ...speech, expression_patterns: next });
                        }}
                      >
                        <option value="rare">rare</option>
                        <option value="occasional">occasional</option>
                        <option value="common">common</option>
                      </select>
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onSpeechChange({
                        ...speech,
                        expression_patterns: speech.expression_patterns.filter((_, i) => i !== idx),
                      })
                    }
                    className="mt-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <Field label="具体例 (pattern)" hint="カンマ区切り（省略可）">
                  <input
                    type="text"
                    className={inputClass}
                    value={(ep.pattern ?? []).join(", ")}
                    placeholder="例: 〜です, 〜ですよ, 〜かも"
                    onChange={(e) => {
                      const next = [...speech.expression_patterns];
                      const arr = e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean);
                      next[idx] = { ...ep, pattern: arr };
                      onSpeechChange({ ...speech, expression_patterns: next });
                    }}
                  />
                </Field>
                <Field label="補足 (note)">
                  <textarea
                    rows={2}
                    className={textareaClass}
                    value={ep.note ?? ""}
                    onChange={(e) => {
                      const next = [...speech.expression_patterns];
                      next[idx] = { ...ep, note: e.target.value };
                      onSpeechChange({ ...speech, expression_patterns: next });
                    }}
                  />
                </Field>
              </div>
            ))}
          </div>
        )}
      </SectionCard>

      <SectionCard
        title="話し方の変化規則 (speech.adaptation)"
        description="状況や相手との関係性に応じた変化ルールと、変わらない特徴"
        action={
          <button
            type="button"
            onClick={() =>
              onSpeechChange({
                ...speech,
                adaptation: {
                  ...speech.adaptation,
                  rules: [...speech.adaptation.rules, { condition: "", adjustment: "" }],
                },
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            変化ルールを追加
          </button>
        }
      >
        <div className="space-y-3">
          {speech.adaptation.rules.map((rule, idx) => (
            <div key={idx} className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label="条件 (condition)" required>
                <textarea
                  rows={2}
                  className={textareaClass}
                  value={rule.condition}
                  onChange={(e) => {
                    const next = [...speech.adaptation.rules];
                    next[idx] = { ...rule, condition: e.target.value };
                    onSpeechChange({
                      ...speech,
                      adaptation: { ...speech.adaptation, rules: next },
                    });
                  }}
                />
              </Field>
              <Field label="調整内容 (adjustment)" required>
                <textarea
                  rows={2}
                  className={textareaClass}
                  value={rule.adjustment}
                  onChange={(e) => {
                    const next = [...speech.adaptation.rules];
                    next[idx] = { ...rule, adjustment: e.target.value };
                    onSpeechChange({
                      ...speech,
                      adaptation: { ...speech.adaptation, rules: next },
                    });
                  }}
                />
              </Field>
              <button
                type="button"
                onClick={() =>
                  onSpeechChange({
                    ...speech,
                    adaptation: {
                      ...speech.adaptation,
                      rules: speech.adaptation.rules.filter((_, i) => i !== idx),
                    },
                  })
                }
                className="mt-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <Field label="不変の特徴 (invariants)">
          <StringListEditor
            items={speech.adaptation.invariants}
            placeholder="例: 基本の一人称は「私」とする"
            addLabel="不変特徴を追加"
            onChange={(invariants) =>
              onSpeechChange({
                ...speech,
                adaptation: { ...speech.adaptation, invariants },
              })
            }
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="絶対規則 (constraints.rules)"
        description="任意。規則が0件の場合は JSON から constraints キー自体が省略されます"
        action={
          <button
            type="button"
            onClick={() =>
              onConstraintsChange({
                rules: [...rules, { id: `rule_${rules.length + 1}`, statement: "" }],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            絶対規則を追加
          </button>
        }
      >
        {rules.length === 0 ? (
          <p className="text-xs text-slate-400">絶対規則はありません（constraints は出力されません）。</p>
        ) : (
          <div className="space-y-3">
            {rules.map((rule, idx) => (
              <div key={idx} className="grid items-start gap-3 rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-[200px_1fr_auto]">
                <Field label="規則ID (id)" required hint="^[a-z][a-z0-9_]*$">
                  <input
                    type="text"
                    className={`${inputClass} font-mono`}
                    value={rule.id}
                    onChange={(e) => {
                      const next = [...rules];
                      next[idx] = { ...rule, id: e.target.value };
                      onConstraintsChange({ rules: next });
                    }}
                  />
                </Field>
                <Field label="内容 (statement)" required>
                  <textarea
                    rows={2}
                    className={textareaClass}
                    value={rule.statement}
                    maxLength={500}
                    onChange={(e) => {
                      const next = [...rules];
                      next[idx] = { ...rule, statement: e.target.value };
                      onConstraintsChange({ rules: next });
                    }}
                  />
                </Field>
                <button
                  type="button"
                  onClick={() => {
                    const next = rules.filter((_, i) => i !== idx);
                    onConstraintsChange(next.length > 0 ? { rules: next } : undefined);
                  }}
                  className="mt-5 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </SectionCard>
    </div>
  );
}
