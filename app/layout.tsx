import type { Metadata } from "next";
import { NavigationProvider } from "./components/navigation-provider";
import "./globals.css";

export const metadata: Metadata = {
	title: "Redflux · Workspace Admin",
	description: "Manage workspace users, roles, permissions, activity, and messages.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full font-sans">
        <NavigationProvider>{children}</NavigationProvider>
      </body>
    </html>
  );
}
