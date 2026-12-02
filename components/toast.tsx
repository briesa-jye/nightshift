"use client";
import { createContext, useCallback, useContext, useState, type ReactNode } from "react";

type T = { id: number; text: string };
const Ctx = createContext<(text: string) => void>(() => {});
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [list, setList] = useState<T[]>([]);
  const push = useCallback((text: string) => {
    const id = Date.now() + Math.random();
    setList((l) => [...l, { id, text }]);
    setTimeout(() => setList((l) => l.filter((x) => x.id !== id)), 3200);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {list.map((t) => (
          <div key={t.id} className="toast-msg">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none"><circle cx="8" cy="8" r="8" fill="#ffb02e" /><path d="M4.6 8.3l2.2 2.2 4.4-4.6" stroke="#07080f" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            {t.text}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
