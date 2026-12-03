"use client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

const createClient = () =>
  new QueryClient({
    defaultOptions: { queries: { refetchOnWindowFocus: false } },
  });

export const AppDataProvider = ({ children }: { children: ReactNode }) => {
  const [client] = useState(createClient);
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
};
