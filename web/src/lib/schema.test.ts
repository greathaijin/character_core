import { describe, expect, it } from "vitest";
import faliettaCore from "../../../production/falietta/character_core.json";
import {
  createDefaultCharacterCore,
  normalizeCharacterCore,
  validateCharacterCore,
  validateCharacterId,
} from "./schema";

describe("Character Core v1 schema validation", () => {
  it("validates production falietta character_core.json", () => {
    expect(validateCharacterCore(faliettaCore)).toEqual([]);
  });

  it("normalizes empty optional fields cleanly", () => {
    const draft = createDefaultCharacterCore();
    draft.identity.name.canonical = "テストキャラ";
    draft.identity.self_concept = ["テスト用の自己認識"];
    draft.personality.temperament[0].description = "好奇心旺盛";
    draft.personality.temperament[0].expression = "すぐ質問する";
    draft.personality.values[0].description = "誠実さ";
    draft.personality.values[0].implication = "嘘をつかない";
    draft.personality.cognitive_style[0].description = "論理的";
    draft.personality.cognitive_style[0].application = "整理して話す";
    draft.personality.emotional_style[0].description = "穏やか";
    draft.constraints = { rules: [] };

    const normalized = normalizeCharacterCore(draft);
    expect(normalized.constraints).toBeUndefined();
    expect(normalized.identity.name.reading).toBeUndefined();
    expect(validateCharacterCore(normalized)).toEqual([]);
  });

  it("validates character IDs", () => {
    expect(validateCharacterId("falietta")).toBeNull();
    expect(validateCharacterId("alice_01-bot")).toBeNull();
    expect(validateCharacterId("")).not.toBeNull();
    expect(validateCharacterId("InvalidUpper")).not.toBeNull();
    expect(validateCharacterId("a".repeat(62))).not.toBeNull();
  });
});
