"use client";

import type { PropsWithChildren } from "react";
import { useRouter } from "next/navigation";
import { RouterProvider } from "react-aria-components";
import { BASE_PATH } from "@/lib/site";

declare module "react-aria-components" {
    interface RouterConfig {
        routerOptions: NonNullable<Parameters<ReturnType<typeof useRouter>["push"]>[1]>;
    }
}

// The router adds the site's folder when it navigates; the address on the link itself needs it too (new tab, copy link).
const useHref = (href: string) => (href.startsWith("/") ? `${BASE_PATH}${href === "/" ? "" : href}` : href);

export const RouteProvider = ({ children }: PropsWithChildren) => {
    const router = useRouter();

    return <RouterProvider navigate={router.push} useHref={useHref}>{children}</RouterProvider>;
};
