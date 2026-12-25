// Shared games arrive as https://…/g#<game> or matewise://g#<game>. The router reads paths, not what's
// after a "#", so the game moves into a parameter of the screen that opens it (shared.tsx).
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  const [before, ...game] = path.split('#');
  if (!game.length || !/(^|\/)g\/?(\?.*)?$/.test(before)) return path;
  return `/shared?g=${encodeURIComponent(game.join('#'))}`;
}
