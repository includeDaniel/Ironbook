/**
 * Link to a YouTube search for how to do the exercise. Opens in the YouTube
 * app when installed. Bundled exercises have no videos of their own yet.
 */
export function videoSearchUrl(exerciseName: string): string {
  const query = `${exerciseName} como fazer`;
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
