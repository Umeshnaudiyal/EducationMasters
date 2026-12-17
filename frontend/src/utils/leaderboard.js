/**
 * Normalize a leaderboard entry's score, maximum marks, accuracy, time, and language.
 * Prevents displaying an impossible denominator (e.g. 126.3 / 100 pts) on multi-test totals
 * or exams worth more than 100 marks when per-candidate max marks are unavailable.
 */
export function resolveLeaderboardItemMetrics(
  item,
  { fallbackMax = null, allowFallbackMax = true, defaultLanguage = 'English' } = {}
) {
  if (!item) {
    return {
      score: 0,
      maxScore: null,
      accuracy: 0,
      timeSpent: 0,
      language: defaultLanguage || 'English',
    };
  }

  const score =
    item.score !== undefined && item.score !== null
      ? Number(item.score)
      : Number(item.total_score ?? 0);

  const rawMax =
    item.max_score ?? item.total_max_score ?? (allowFallbackMax ? fallbackMax : null);
  const parsedMax = rawMax !== null && rawMax !== undefined ? Number(rawMax) : null;

  const maxScore =
    parsedMax !== null && Number.isFinite(parsedMax) && parsedMax > 0 && score <= parsedMax
      ? parsedMax
      : null;

  const accuracy =
    item.accuracy !== undefined && item.accuracy !== null
      ? Number(item.accuracy)
      : Number(item.avg_accuracy ?? 0);

  const timeSpent = item.time_spent_seconds ?? item.total_time_spent ?? 0;
  const language = item.language || defaultLanguage || 'English';

  return { score, maxScore, accuracy, timeSpent, language };
}

