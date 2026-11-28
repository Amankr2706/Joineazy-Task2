import { createContext, useCallback, useContext, useState } from 'react';
import { AlertCircle, CheckCircle2 } from 'lucide-react';

const ToastContext = createContext(() => {});

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);

  const push = useCallback((message, tone = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setItems((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div
        className="pointer-events-none fixed bottom-5 right-5 z-[60]
                   flex flex-col gap-2"
        aria-live="polite"
      >
        {items.map((t) => {
          const Icon = t.tone === 'error' ? AlertCircle : CheckCircle2;
          const color = t.tone === 'error' ? 'text-rose-400' : 'text-brand-200';
          return (
            <div
              key={t.id}
              className="pointer-events-auto flex animate-pop items-center
                         gap-3 rounded-lg bg-ink px-4 py-3 text-sm
                         text-white shadow-lift"
            >
              <Icon size={18} className={color} />
              {t.message}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
