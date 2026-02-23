"use client";

import { createContext, useContext, useState, useCallback } from "react";
import { DeployAgentModal } from "./DeployAgentModal";

type DeployModalContextValue = {
  openDeployModal: () => void;
};

const DeployModalContext = createContext<DeployModalContextValue | null>(null);

export function DeployModalProvider({
  children,
  stripeEnabled = false,
  paypalEnabled = false,
}: {
  children: React.ReactNode;
  stripeEnabled?: boolean;
  paypalEnabled?: boolean;
}) {
  const [open, setOpen] = useState(false);

  const openDeployModal = useCallback(() => setOpen(true), []);
  const onClose = useCallback(() => setOpen(false), []);
  const onSuccess = useCallback(() => {
    setOpen(false);
    window.location.reload();
  }, []);

  return (
    <DeployModalContext.Provider value={{ openDeployModal }}>
      {children}
      <DeployAgentModal
        open={open}
        onClose={onClose}
        onSuccess={onSuccess}
      />
    </DeployModalContext.Provider>
  );
}

export function useDeployModal() {
  const ctx = useContext(DeployModalContext);
  return ctx ?? { openDeployModal: () => {} };
}
