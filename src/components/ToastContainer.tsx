import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useTambola } from '../context/TambolaContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useTambola();

  const iconMap = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0" />,
    info: <Info className="w-5 h-5 text-[#123B32] shrink-0" />,
    warning: <AlertCircle className="w-5 h-5 text-amber-700 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-[#A62E36] shrink-0" />,
  };

  return (
    <div
      className="no-print fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 w-[calc(100vw-2.5rem)] max-w-sm pointer-events-none"
      aria-live="polite"
    >
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2 }}
            className="pointer-events-auto card-ivory rounded-2xl p-4 flex items-start gap-3 shadow-2xl border-l-4 border-l-[#D5B16C]"
          >
            {iconMap[toast.tone]}
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-sm text-[#123B32]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#123B32]/80 mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#123B32]/50 hover:text-[#123B32] p-0.5"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
