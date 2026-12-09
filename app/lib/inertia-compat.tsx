"use client";

import { useEffect, useState } from "react";
import NextLink from "next/link";
import type { ComponentProps, SubmitEvent } from "react";
import { api } from "./api";

export function Head({ title }: { title?: string }) {
  useEffect(() => {
    if (title) document.title = title;
  }, [title]);
  return null;
}

export function Link(props: ComponentProps<typeof NextLink>) {
  return <NextLink {...props} />;
}

function navigate(href: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent("app:navigate", { detail: { href } }));
}

type FormValues = Record<string, unknown>;
function endpoint(url: string) {
  if (url.startsWith("/api/")) return url;
  if (url === "/login") return "/api/auth/login";
  if (url === "/logout") return "/api/auth/logout";
  if (url === "/profile/email") return "/api/profile/email";
  if (url === "/profile/password") return "/api/profile/password";
  return `/api${url}`;
}

export function useForm<T extends FormValues>(initial: T) {
  const [data, setValues] = useState<T>(initial);
  const [processing, setProcessing] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  function setData<K extends keyof T>(key: K, value: T[K]): void;
  function setData(value: T): void;
  function setData<K extends keyof T>(keyOrValues: K | T, value?: T[K]) {
    setValues((current) => typeof keyOrValues === "object" ? keyOrValues : { ...current, [keyOrValues]: value });
  }
  function reset(...keys: (keyof T)[]) {
    setValues((current) => {
      const next = { ...current };
      for (const key of keys.length ? keys : Object.keys(initial) as (keyof T)[]) next[key] = initial[key];
      return next;
    });
  }
  async function submit(method: string, url: string, options?: { onSuccess?: () => void }, submittedValues?: T) {
    setProcessing(true);
    setErrors({});
    try {
      await api(endpoint(url), { method, body: JSON.stringify(submittedValues ?? data) });
      options?.onSuccess?.();
      if (url === "/login") window.location.assign("/dashboard");
      else if (url.startsWith("/profile/")) window.location.reload();
      else if (url === "/page-permissions") {
        window.sessionStorage.setItem("page-permissions-status", "Permissions saved.");
        window.location.reload();
      }
      else navigate(url.startsWith("/users") ? "/users" : url.startsWith("/roles") ? "/roles" : "/pages");
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : "Could not save.";
      setErrors({ form: message });
      if (url !== "/login") window.alert(message);
    } finally {
      setProcessing(false);
    }
  }
  return {
    data,
    setData,
    processing,
    errors,
    post: (url: string, values?: T) => void submit("POST", url, undefined, values),
    put: (url: string) => void submit("PUT", url),
    patch: (url: string, options?: { onSuccess?: () => void }) => void submit("PATCH", url, options),
    reset,
  };
}

export const router = {
  delete: async (url: string) => {
    if (!window.confirm("Delete this record? This cannot be undone.")) return;
    try {
      await api(endpoint(url), { method: "DELETE" });
      if (url.includes("/conversations/")) navigate("/messages");
      else window.location.reload();
    }
    catch (reason) { window.alert(reason instanceof Error ? reason.message : "Could not delete."); }
  },
  visit: navigate,
  post: (url: string) => {
    void api(endpoint(url), { method: "POST" })
      .then(() => window.location.assign("/login"))
      .catch((reason) => window.alert(reason instanceof Error ? reason.message : "Could not sign out."));
  },
};

export function usePage() {
  return { props: { status: null, error: null } };
}

export function preventDefault(event: SubmitEvent<HTMLFormElement>) { event.preventDefault(); }
