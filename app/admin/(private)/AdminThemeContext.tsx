"use client";

import { createContext, useContext } from "react";

const AdminThemeContext = createContext<boolean>(true);

export function AdminThemeProvider({ darkMode, children }: { darkMode: boolean; children: React.ReactNode }) {
  return (
    <AdminThemeContext.Provider value={darkMode}>
      {children}
    </AdminThemeContext.Provider>
  );
}

export function useAdminTheme() {
  return useContext(AdminThemeContext);
}
