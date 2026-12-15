import { Plus, Trash2 } from "lucide-react";
import type { AwarenessLevel, CharacterCoreV1 } from "../types";
import { Field, SectionCard, StringListEditor, inputClass } from "./FormPrimitives";

export function IdentityForm({
  identity,
  onChange,
}: {
  identity: CharacterCoreV1["identity"];
  onChange: (next: CharacterCoreV1["identity"]) => void;
}) {
  const { name, profile, roles, self_concept, identity_truths = [] } = identity;

  return (
    <div className="space-y-5">
      <SectionCard title="名前 (identity.name)" description="キャラクターを識別する恒常的な名称">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="正式名称 (canonical)" required hint="PAW の表示名としても使用されます">
            <input
              type="text"
              className={inputClass}
              value={name.canonical}
              maxLength={100}
              placeholder="例: ファリエッタ・スノーフレイク"
              onChange={(e) =>
                onChange({ ...identity, name: { ...name, canonical: e.target.value } })
              }
            />
          </Field>
          <Field label="読み (reading)" hint="任意">
            <input
              type="text"
              className={inputClass}
              value={name.reading ?? ""}
              maxLength={100}
              placeholder="例: ファリエッタ・スノーフレイク"
              onChange={(e) =>
                onChange({ ...identity, name: { ...name, reading: e.target.value } })
              }
            />
          </Field>
        </div>

        <Field label="別名・通称 (aliases)" hint="最大5件">
          <StringListEditor
            items={name.aliases ?? []}
            maxItems={5}
            placeholder="例: ファリちゃん"
            addLabel="別名を追加"
            onChange={(aliases) => onChange({ ...identity, name: { ...name, aliases } })}
          />
        </Field>
      </SectionCard>

      <SectionCard title="基本属性 (identity.profile)" description="存在種別や年齢などの基本情報">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="存在種別 (kind)" required hint="例: human, beastkin, spirit, android">
            <input
              type="text"
              className={inputClass}
              value={profile.kind}
              maxLength={100}
              onChange={(e) =>
                onChange({ ...identity, profile: { ...profile, kind: e.target.value } })
              }
            />
          </Field>
          <Field label="亜種・系統 (subtype)" hint="例: wolf, fox, cat">
            <input
              type="text"
              className={inputClass}
              value={profile.subtype ?? ""}
              maxLength={100}
              onChange={(e) =>
                onChange({ ...identity, profile: { ...profile, subtype: e.target.value } })
              }
            />
          </Field>
          <Field label="性別 / ジェンダー表現 (gender)">
            <input
              type="text"
              className={inputClass}
              value={profile.gender ?? ""}
              maxLength={100}
              placeholder="例: female"
              onChange={(e) =>
                onChange({ ...identity, profile: { ...profile, gender: e.target.value } })
              }
            />
          </Field>
          <Field label="年齢 (age)" hint="整数または young_adult 等の文字列">
            <input
              type="text"
              className={inputClass}
              value={profile.age === undefined ? "" : String(profile.age)}
              placeholder="例: 11 または young_adult"
              onChange={(e) => {
                const raw = e.target.value;
                const parsed = /^\d+$/.test(raw.trim()) ? Number(raw.trim()) : raw;
                onChange({ ...identity, profile: { ...profile, age: parsed } });
              }}
            />
          </Field>
          <Field label="出身世界 (origin_world)">
            <input
              type="text"
              className={inputClass}
              value={profile.origin_world ?? ""}
              maxLength={100}
              onChange={(e) =>
                onChange({
                  ...identity,
                  profile: { ...profile, origin_world: e.target.value },
                })
              }
            />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="役割・所属 (identity.roles)"
        description="恒常的な社会的・機能的立場（最大8件）"
        action={
          roles.length < 8 && (
            <button
              type="button"
              onClick={() => onChange({ ...identity, roles: [...roles, { role: "" }] })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              役割を追加
            </button>
          )
        }
      >
        {roles.length === 0 && (
          <p className="text-xs text-slate-400">役割はまだありません。</p>
        )}
        <div className="space-y-3">
          {roles.map((r, idx) => (
            <div key={idx} className="grid items-end gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-[1fr_1fr_auto]">
              <Field label="役割・職業 (role)">
                <input
                  type="text"
                  className={inputClass}
                  value={r.role ?? ""}
                  placeholder="例: alchemist"
                  onChange={(e) => {
                    const next = [...roles];
                    next[idx] = { ...r, role: e.target.value };
                    onChange({ ...identity, roles: next });
                  }}
                />
              </Field>
              <Field label="組織・所属 (organization)">
                <input
                  type="text"
                  className={inputClass}
                  value={r.organization ?? ""}
                  placeholder="任意"
                  onChange={(e) => {
                    const next = [...roles];
                    next[idx] = { ...r, organization: e.target.value };
                    onChange({ ...identity, roles: next });
                  }}
                />
              </Field>
              <button
                type="button"
                onClick={() =>
                  onChange({ ...identity, roles: roles.filter((_, i) => i !== idx) })
                }
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </SectionCard>

      <SectionCard
        title="自己認識 (identity.self_concept)"
        description="キャラクター本人が自分自身をどのような存在だと認識しているか（1〜8件）"
      >
        <StringListEditor
          items={self_concept}
          minItems={1}
          maxItems={8}
          placeholder="例: 自分はまだ未熟な錬金術師だと認識している。"
          addLabel="自己認識を追加"
          onChange={(next) => onChange({ ...identity, self_concept: next })}
        />
      </SectionCard>

      <SectionCard
        title="アイデンティティ上の真実 (identity.identity_truths)"
        description="任意・最大8件。他フィールドで表現しにくい客観的事実"
        action={
          identity_truths.length < 8 && (
            <button
              type="button"
              onClick={() =>
                onChange({
                  ...identity,
                  identity_truths: [...identity_truths, { statement: "", awareness: "known" }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <Plus className="h-3.5 w-3.5" />
              真実を追加
            </button>
          )
        }
      >
        {identity_truths.length === 0 ? (
          <p className="text-xs text-slate-400">設定されていません（省略可能）。</p>
        ) : (
          <div className="space-y-3">
            {identity_truths.map((truth, idx) => (
              <div
                key={idx}
                className="grid items-end gap-3 rounded-lg border border-slate-100 bg-slate-50/70 p-3 sm:grid-cols-[1fr_180px_auto]"
              >
                <Field label="事実 (statement)" required>
                  <input
                    type="text"
                    className={inputClass}
                    value={truth.statement}
                    maxLength={300}
                    onChange={(e) => {
                      const next = [...identity_truths];
                      next[idx] = { ...truth, statement: e.target.value };
                      onChange({ ...identity, identity_truths: next });
                    }}
                  />
                </Field>
                <Field label="本人の認識 (awareness)" required>
                  <select
                    className={inputClass}
                    value={truth.awareness}
                    onChange={(e) => {
                      const next = [...identity_truths];
                      next[idx] = { ...truth, awareness: e.target.value as AwarenessLevel };
                      onChange({ ...identity, identity_truths: next });
                    }}
                  >
                    <option value="known">known（知っている）</option>
                    <option value="unknown">unknown（知らない）</option>
                    <option value="misunderstood">misunderstood（誤解している）</option>
                  </select>
                </Field>
                <button
                  type="button"
                  onClick={() =>
                    onChange({
                      ...identity,
                      identity_truths: identity_truths.filter((_, i) => i !== idx),
                    })
                  }
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-rose-50 hover:text-rose-600"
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
