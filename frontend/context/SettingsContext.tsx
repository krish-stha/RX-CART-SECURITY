"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { api } from "@/lib/api";

interface Settings {
  companyName: string;
  tagline: string;
  logo?: string;
  supportEmail: string;
  supportPhone: string;
  address: string;
  payments: { cod: boolean; esewa: boolean; khalti: boolean };
}

const fallback: Settings = {
  companyName: "RxCart",
  tagline: "Your pharmacy, without the queue.",
  supportEmail: "support@rxcart.com",
  supportPhone: "+977-1-4000000",
  address: "Kathmandu, Nepal",
  payments: { cod: true, esewa: true, khalti: true },
};

const SettingsContext = createContext<Settings>(fallback);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<Settings>(fallback);

  useEffect(() => {
    api<{ settings: Settings }>("/settings")
      .then((d) => setSettings(d.settings))
      .catch(() => {});
  }, []);

  return (
    <SettingsContext.Provider value={settings}>
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);