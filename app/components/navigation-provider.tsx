"use client";

import { useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";

type NavigationEvent = CustomEvent<{ href: string }>;

export function NavigationProvider({ children }: { children: ReactNode }) {
	const router = useRouter();

	useEffect(() => {
		const handleNavigation = (event: Event) => {
			const { href } = (event as NavigationEvent).detail;
			if (href) router.push(href);
		};

		window.addEventListener("app:navigate", handleNavigation);
		return () => window.removeEventListener("app:navigate", handleNavigation);
	}, [router]);

	return children;
}
