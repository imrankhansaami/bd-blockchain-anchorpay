"use client";

import useSWR, { type SWRConfiguration } from "swr";
import { apiFetch } from "./api";

export const fetcher = <T,>(url: string) => apiFetch<T>(url);

export function useApi<T>(key: string | null, options?: SWRConfiguration<T>) {
  return useSWR<T>(key, fetcher, {
    revalidateOnFocus: false,
    shouldRetryOnError: false,
    ...options,
  });
}
