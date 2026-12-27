// Shared games arrive as https://…/g#<game> or matewise://g#<game>. The router reads paths, not what's
// after a "#", so the game moves into a parameter of the screen that opens it (shared.tsx).
// Something shared from another app arrives as matewise://expo-sharing; incoming.tsx picks it up. The time
// makes each share a screen of its own, also when the last one is still open.
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  if (/^(\w+:\/\/|\/)?expo-sharing\b/.test(path)) return `/incoming?at=${Date.now()}`;
  const [before, ...game] = path.split('#');
  if (!game.length || !/(^|\/)g\/?(\?.*)?$/.test(before)) return path;
  return `/shared?g=${encodeURIComponent(game.join('#'))}`;
}
