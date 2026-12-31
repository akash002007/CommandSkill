// Platform rubrics are shared by new syncs and reads of older cached metrics.
function evaluate(parts: number[]) {
  const points = parts.map(v => Number.isFinite(v) ? Math.max(0, v) : 0);
  return {
    score: Math.min(100, Math.round(points.reduce((sum, n) => sum + n, 0))),
    confidence: Math.round(100 * points.filter(n => n > 0).length / points.length),
  };
}

export function scoreCodeforces(rating: number, solved: number, hard: number, contests: number) {
  return evaluate([Math.min(Math.round(rating / 45), 40), Math.min(Math.round(solved / 4), 30),
    Math.min(hard * 2, 15), Math.min(Math.round(contests * 1.2), 15)]);
}

export function scoreLeetCode(solved: number, medium: number, hard: number, rating: number, contests: number) {
  return evaluate([Math.min(Math.round(solved / 8), 35), Math.min(Math.round(medium * 0.3 + hard * 1.2), 35),
    Math.min(Math.round(rating / 100), 20), Math.min(contests * 2, 10)]);
}

export function scoreHuggingFace(models: number, datasets: number, spaces: number, likes: number) {
  return evaluate([models * 20, datasets * 15, spaces * 15, models + datasets + spaces ? Math.min(likes * 2, 20) : 0]);
}
