<template>
    <div v-for="position in positions" :key="position" class="toast-host" :class="`toast-host--${position}`">
        <TransitionGroup name="toast">
            <div v-for="toast in byPosition(position)" :key="toast.id" class="toast" :class="`toast--${toast.type}`"
                role="status" @click="dismissToast(toast.id)">
                <span class="toast__icon" aria-hidden="true">{{ icons[toast.type] }}</span>
                <p class="toast__text">{{ toast.message }}</p>
            </div>
        </TransitionGroup>
    </div>
</template>

<script lang="ts" setup>
    import { toasts, dismissToast, type ToastPosition, type ToastType } from '@/assets/utils/toast';

    const positions: ToastPosition[] = ['top', 'top-right'];
    const icons: Record<ToastType, string> = { success: '✓', info: 'i', warning: '!', error: '✕' };

    const byPosition = (position: ToastPosition) => toasts.value.filter(t => t.position === position);
</script>

<style scoped>
    .toast-host
    {
        position: fixed;
        inset: 0;
        display: flex;
        flex-direction: column;
        padding: 2em;
        overflow: hidden;
        z-index: 1090;
        pointer-events: none;
    }

    .toast-host--top { align-items: center; }
    .toast-host--top-right { align-items: flex-end; }

    .toast
    {
        display: inline-flex;
        align-items: center;
        min-height: 4em;
        margin: 0.5em 0;
        border-radius: 0.25em;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12), 0 0 6px rgba(0, 0, 0, 0.04);
        color: #fff;
        cursor: pointer;
        pointer-events: auto;
    }

    .toast--success { background-color: #28a745; }
    .toast--info { background-color: #17a2b8; }
    .toast--warning { background-color: #ffc107; color: #000; }
    .toast--error { background-color: #dc3545; }

    .toast__icon
    {
        display: grid;
        place-items: center;
        width: 27px;
        min-width: 27px;
        height: 27px;
        margin-left: 1em;
        border: 2px solid currentColor;
        border-radius: 50%;
        font-weight: 700;
        font-size: 14px;
    }

    .toast__text
    {
        margin: 0;
        padding: 1.5em 1em;
        word-break: break-word;
    }

    .toast-enter-active,
    .toast-leave-active { transition: opacity 150ms ease-out, transform 150ms ease-out; }

    .toast-enter-from { opacity: 0; transform: translateY(-100%); }
    .toast-leave-to { opacity: 0; }

    @media print
    {
        .toast-host { display: none; }
    }
</style>
