export type StrengthLevel = "low" | "medium" | "high";
export type AwarenessLevel = "known" | "unknown" | "misunderstood";
export type ExpressionFrequency = "rare" | "occasional" | "common";

export interface CharacterCoreV1 {
  identity: {
    name: {
      canonical: string;
      reading?: string;
      aliases?: string[];
    };
    profile: {
      kind: string;
      subtype?: string;
      gender?: string;
      age?: number | string;
      origin_world?: string;
    };
    roles: Array<{
      role?: string;
      organization?: string;
    }>;
    self_concept: string[];
    identity_truths?: Array<{
      statement: string;
      awareness: AwarenessLevel;
    }>;
  };
  personality: {
    temperament: Array<{
      trait: string;
      description: string;
      expression: string;
      strength: StrengthLevel;
    }>;
    values: Array<{
      value: string;
      description: string;
      implication: string;
      priority: StrengthLevel;
    }>;
    cognitive_style: Array<{
      pattern: string;
      description: string;
      application: string;
      strength: StrengthLevel;
    }>;
    emotional_style: Array<{
      pattern: string;
      description: string;
    }>;
    internal_tensions?: Array<{
      tension: string;
      side_a: string;
      side_b: string;
      resolution: string;
    }>;
  };
  speech: {
    language: {
      primary: string;
      dialect: {
        name: string;
        strength: number;
      } | null;
    };
    references: {
      first_person: string[];
      second_person: string[];
      addressing: {
        use_name_when_known: boolean;
        default_name_suffix: string | null;
        allowed_suffixes: Array<string | null>;
      };
    };
    register: {
      politeness: number;
      formality: number;
    };
    rhythm: {
      sentence_length: number;
      sentence_complexity: number;
      fragment_frequency: number;
    };
    lexicon: {
      vocabulary_level: number;
      preferred_expressions: string[];
      avoided_expressions: string[];
    };
    delivery: {
      directness: number;
      softening: number;
    };
    expression_patterns: Array<{
      type: string;
      pattern?: string[];
      frequency: ExpressionFrequency;
      note?: string;
    }>;
    adaptation: {
      rules: Array<{
        condition: string;
        adjustment: string;
      }>;
      invariants: string[];
    };
  };
  constraints?: {
    rules: Array<{
      id: string;
      statement: string;
    }>;
  };
}

export interface DialogueExample {
  id: string;
  tags?: string[];
  situation: string;
  user: string;
  reply: string;
  emotion?: string;
  familiarity?: string;
  keywords?: string[];
  [key: string]: unknown;
}

export type CharacterStatus = "draft" | "active" | "archived";
export type FilesystemMode = "off" | "readonly" | "sandbox";
export type TerminalMode = "off" | "approve_all" | "sandbox_auto";
export type AutonomyLevel = "quiet" | "normal" | "active";
export type TrustLevel = "full" | "untrusted";

export interface PawMcpGrant {
  server_id: string;
  enabled: boolean;
  allowed_tools: string[];
  trust_override: TrustLevel | null;
}

export interface PawCharacterConfig {
  schema_version: 1;
  status: CharacterStatus;
  avatar: {
    source: "none" | "repo" | "url";
    path?: string;
    url?: string;
    accent_color: string;
  };
  agent_config: {
    agent_enabled: boolean;
    model_provider: string;
    model_name: string;
    filesystem_mode: FilesystemMode;
    terminal_mode: TerminalMode;
    workspace_subdir: string;
    autonomy_level: AutonomyLevel;
    system_prompt_extra: string;
    extra_toolsets: string[];
  };
  mcp_grants: PawMcpGrant[];
}

export interface CharacterBundle {
  characterId: string;
  core: CharacterCoreV1;
  dialogueExamples: DialogueExample[];
  pawConfig: PawCharacterConfig;
  avatarUpload?: {
    filename: string;
    base64: string;
    mimeType: string;
    previewUrl: string;
  } | null;
}

export interface ValidationIssue {
  path: string;
  message: string;
}
