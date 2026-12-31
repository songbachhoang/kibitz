import { configDefaults, defineConfig } from "vitest/config";

// The shared logic and the web app. The phone app has tests of its own, with its own paths (mobile/).
export default defineConfig({ test: { exclude: [...configDefaults.exclude, "mobile/**"] } });
