import { ref } from 'vue';

export type ToastType = 'success' | 'info' | 'warning' | 'error';
export type ToastPosition = 'top' | 'top-right';

export interface ToastOptions {
    position?: ToastPosition;
    duration?: number;
}

export interface Toast {
    id: number;
    type: ToastType;
    message: string;
    position: ToastPosition;
}

const DEFAULT_DURATION = 3000;

export const toasts = ref<Toast[]>([]);
let nextId = 0;

export function dismissToast(id: number): void {
    toasts.value = toasts.value.filter(t => t.id !== id);
}

function show(type: ToastType, message: string, options: ToastOptions = {}): void {
    const id = nextId++;
    toasts.value.push({ id, type, message, position: options.position ?? 'top' });
    setTimeout(() => dismissToast(id), options.duration ?? DEFAULT_DURATION);
}

const api = {
    success: (message: string, options?: ToastOptions) => show('success', message, options),
    info: (message: string, options?: ToastOptions) => show('info', message, options),
    warning: (message: string, options?: ToastOptions) => show('warning', message, options),
    error: (message: string, options?: ToastOptions) => show('error', message, options),
};

export function useToast() {
    return api;
}
