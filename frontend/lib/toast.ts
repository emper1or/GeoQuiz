import { create } from "zustand";

type ToastType = "success" | "error" | "info" | "warning";

type Toast = {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
};

type ToastStore = {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
};

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id, duration: toast.duration ?? 4000 }],
    }));
  },
  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    }));
  },
  clearToasts: () => set({ toasts: [] }),
}));

// Convenience functions
export function toastSuccess(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "success", title, message });
}

export function toastError(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "error", title, message });
}

export function toastInfo(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "info", title, message });
}

export function toastWarning(title: string, message?: string) {
  useToastStore.getState().addToast({ type: "warning", title, message });
}
