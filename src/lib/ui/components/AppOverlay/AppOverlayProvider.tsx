"use client";
import { useCallback, useMemo, useState, type ReactNode } from "react";
import { OverlayStackContext } from "./OverlayContext";
type Layer = { id: string; parent: string | null };
const orderLayers = (layers: readonly Layer[]) => {
  const ordered: string[] = [];
  const visit = (parent: string | null) => {
    layers
      .filter((layer) => layer.parent === parent)
      .forEach((layer) => {
        if (ordered.includes(layer.id)) return;
        ordered.push(layer.id);
        visit(layer.id);
      });
  };
  visit(null);
  layers
    .filter((layer) => !ordered.includes(layer.id))
    .forEach((layer) => {
      if (ordered.includes(layer.id)) return;
      ordered.push(layer.id);
      visit(layer.id);
    });
  return ordered;
};
export const AppOverlayProvider = ({ children }: { children: ReactNode }) => {
  const [layers, setLayers] = useState<readonly Layer[]>([]);
  const register = useCallback(
    (id: string, parent: string | null) =>
      setLayers((current) =>
        current.some((layer) => layer.id === id)
          ? current
          : [...current, { id, parent }],
      ),
    [],
  );
  const unregister = useCallback(
    (id: string) =>
      setLayers((current) => current.filter((layer) => layer.id !== id)),
    [],
  );
  const value = useMemo(
    () => ({ ids: orderLayers(layers), register, unregister }),
    [layers, register, unregister],
  );
  return (
    <OverlayStackContext.Provider value={value}>
      {children}
    </OverlayStackContext.Provider>
  );
};
