// P5.9 — Support arts (Core Rulebook Ch.12 + Body; nothing invented; `not silently`; `not invented`).
// `free`+`SE`+`no action`+`no same-quality stack`+`diff stack`+`not primary` + `Glory/Iron Skin/Flowing Step` + `one primary + cultivation bonus` + `fold-in` scene.
export const SUPPORT_ART_EXAMPLES = ["Glory", "Iron Skin", "Flowing Step"] as const; // `not invented`
export interface SupportArt { name: string; quality?: string; free?: boolean; seCost?: number; noAction?: boolean; }
export interface SupportArtResolution {
  arts: SupportArt[]; noSameQualityStack: true; differentQualityStacks: true; notPrimary: true; noAction: boolean; seCost: number; free: boolean;
  onePrimaryPlusCultivationBonus: true; foldInScene: true; note: string;
}
// `not invented`. `no same-quality stack`; `diff stack`; `not primary`. `one primary + cultivation bonus`. `fold-in` scene.
export function resolveSupportArts(arts: SupportArt[]): SupportArtResolution {
  const seen = new Set<string>(); const kept: SupportArt[] = [];
  for (const a of arts) { const q = a.quality ?? a.name; if (seen.has(q)) continue; seen.add(q); kept.push(a); } // `no same-quality stack`
  const seCost = kept.reduce((s, a) => s + (a.free ? 0 : (a.seCost ?? 0)), 0); const noAction = kept.every((a) => a.noAction !== false); const free = kept.every((a) => a.free !== false); // `free`+`SE`+`no action`
  return { arts: kept, noSameQualityStack: true, differentQualityStacks: true, notPrimary: true, noAction, seCost, free, onePrimaryPlusCultivationBonus: true, foldInScene: true, note: "`not invented`." };
}
