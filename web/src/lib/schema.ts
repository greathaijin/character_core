import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import schemaJson from "@schema";
import type {
  CharacterCoreV1,
  PawCharacterConfig,
  ValidationIssue,
} from "../types";

const ajv = new Ajv2020({ allErrors: true, strict: false });
addFormats(ajv);
const validateFn = ajv.compile(schemaJson);

export const CHARACTER_ID_RE = /^[a-z0-9][a-z0-9_-]{0,60}$/;

export function validateCharacterId(id: string): string | null {
  if (!id) return "キャラクターIDは必須です";
  if (!CHARACTER_ID_RE.test(id)) {
    return "英小文字・数字で始まり、a-z, 0-9, _, - のみ（最大61文字）で指定してください";
  }
  return null;
}

export function validateCharacterCore(data: unknown): ValidationIssue[] {
  const valid = validateFn(data);
  if (valid || !validateFn.errors) return [];
  return validateFn.errors.map((err) => ({
    path: err.instancePath || "/",
    message: err.message || "スキーマ検証エラー",
  }));
}

/**
 * Clean optional empty fields before saving / validating against Character Core v1
 * where `additionalProperties: false` and `minLength: 1` / `minItems: 1` apply.
 */
export function normalizeCharacterCore(raw: CharacterCoreV1): CharacterCoreV1 {
  const core = structuredClone(raw);

  // identity.name
  if (!core.identity.name.reading?.trim()) delete core.identity.name.reading;
  if (!core.identity.name.aliases || core.identity.name.aliases.length === 0) {
    delete core.identity.name.aliases;
  }

  // identity.profile
  if (!core.identity.profile.subtype?.trim()) delete core.identity.profile.subtype;
  if (!core.identity.profile.gender?.trim()) delete core.identity.profile.gender;
  if (
    core.identity.profile.age === undefined ||
    core.identity.profile.age === "" ||
    (typeof core.identity.profile.age === "number" && Number.isNaN(core.identity.profile.age))
  ) {
    delete core.identity.profile.age;
  }
  if (!core.identity.profile.origin_world?.trim()) delete core.identity.profile.origin_world;

  // identity.roles
  core.identity.roles = core.identity.roles
    .map((r) => {
      const item: { role?: string; organization?: string } = {};
      if (r.role?.trim()) item.role = r.role.trim();
      if (r.organization?.trim()) item.organization = r.organization.trim();
      return item;
    })
    .filter((r) => r.role || r.organization);

  // identity.identity_truths
  if (!core.identity.identity_truths || core.identity.identity_truths.length === 0) {
    delete core.identity.identity_truths;
  }

  // personality.internal_tensions
  if (!core.personality.internal_tensions || core.personality.internal_tensions.length === 0) {
    delete core.personality.internal_tensions;
  }

  // speech.expression_patterns
  core.speech.expression_patterns = core.speech.expression_patterns.map((ep) => {
    const next = { ...ep };
    if (!next.pattern || next.pattern.length === 0) delete next.pattern;
    if (!next.note?.trim()) delete next.note;
    return next;
  });

  // constraints (must be omitted when empty)
  if (!core.constraints || !core.constraints.rules || core.constraints.rules.length === 0) {
    delete core.constraints;
  }

  return core;
}

export function createDefaultCharacterCore(): CharacterCoreV1 {
  return {
    identity: {
      name: {
        canonical: "",
        reading: "",
        aliases: [],
      },
      profile: {
        kind: "human",
      },
      roles: [{ role: "" }],
      self_concept: [""],
    },
    personality: {
      temperament: [
        {
          trait: "curious",
          description: "",
          expression: "",
          strength: "medium",
        },
      ],
      values: [
        {
          value: "sincerity",
          description: "",
          implication: "",
          priority: "medium",
        },
      ],
      cognitive_style: [
        {
          pattern: "thoughtful",
          description: "",
          application: "",
          strength: "medium",
        },
      ],
      emotional_style: [
        {
          pattern: "calm",
          description: "",
        },
      ],
    },
    speech: {
      language: {
        primary: "ja",
        dialect: null,
      },
      references: {
        first_person: ["私"],
        second_person: ["あなた"],
        addressing: {
          use_name_when_known: true,
          default_name_suffix: "さん",
          allowed_suffixes: ["さん", null],
        },
      },
      register: {
        politeness: 2,
        formality: 2,
      },
      rhythm: {
        sentence_length: 2,
        sentence_complexity: 2,
        fragment_frequency: 1,
      },
      lexicon: {
        vocabulary_level: 2,
        preferred_expressions: [],
        avoided_expressions: [],
      },
      delivery: {
        directness: 2,
        softening: 2,
      },
      expression_patterns: [],
      adaptation: {
        rules: [],
        invariants: [],
      },
    },
  };
}

export function createDefaultPawConfig(): PawCharacterConfig {
  return {
    schema_version: 1,
    status: "active",
    avatar: {
      source: "none",
      accent_color: "#6366f1",
    },
    agent_config: {
      agent_enabled: true,
      model_provider: "openrouter",
      model_name: "anthropic/claude-sonnet-4.6",
      filesystem_mode: "off",
      terminal_mode: "off",
      workspace_subdir: "",
      autonomy_level: "normal",
      system_prompt_extra: "",
      extra_toolsets: [],
    },
    mcp_grants: [],
  };
}
