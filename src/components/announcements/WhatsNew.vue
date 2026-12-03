<template>
    <teleport to="body">
        <div class="wn-bg" v-if="visible" @click.self="dismiss">
            <div class="wn-modal" role="dialog" aria-modal="true" aria-labelledby="wn-title">
                <div class="wn-badge">What's new</div>
                <h2 id="wn-title" class="wn-title">Assignment History</h2>
                <p class="wn-lead">
                    See at a glance how often each publisher has had a student part, so assignments are
                    shared out fairly.
                </p>

                <div class="wn-sample" aria-hidden="true">
                    <div class="wn-row">
                        <span class="wn-name">Dennis Tan</span>
                        <span class="wn-none">None</span>
                    </div>
                    <div class="wn-row">
                        <span class="wn-name">Alfred Bong <span class="wn-count">2</span></span>
                        <span class="wn-chips">
                            <span class="wn-chip">Nov 2026 week 1</span>
                            <span class="wn-chip">Dec 2026 week 2</span>
                        </span>
                    </div>
                </div>

                <ul class="wn-list">
                    <li><strong>Two tabs:</strong> Bible Reading and Apply Yourself (Students).</li>
                    <li><strong>Every week with a part</strong> is listed per publisher, oldest to newest.
                        "None" means they haven't had one yet.</li>
                    <li><strong>Sorted by fewest parts</strong> first, then by name, so you can see who is due
                        next. You can also sort by name, longest without a part, or most parts.</li>
                    <li>Open it any time with the <strong>History</strong> button at the top, next to
                        <strong>S-89 Slips</strong>.</li>
                </ul>

                <div class="wn-actions">
                    <button class="wn-btn-outline" @click="dismiss">Got it</button>
                    <button class="wn-btn-solid" @click="openHistory">Open History</button>
                </div>
            </div>
        </div>
    </teleport>
</template>

<script setup lang="ts">
    import { computed, onMounted, onUnmounted } from 'vue';
    import { useStorage } from '@vueuse/core';
    import { useViewStore } from '@/stores/views';

    // Bump the key for the next announcement so it shows once again.
    const SEEN_KEY = 'khmsts-whatsnew-history'

    const viewStore = useViewStore()
    const seen = useStorage<boolean>(SEEN_KEY, false)

    // Wait until setup is done and no other modal (survey, alerts) is open.
    const visible = computed<boolean>(() =>
        !seen.value &&
        !viewStore.welcomePage &&
        !viewStore.survey &&
        !viewStore.popUpAlert
    )

    function dismiss(): void {
        seen.value = true
    }

    function openHistory(): void {
        seen.value = true
        viewStore.setView('history')
    }

    function onKeydown(e: KeyboardEvent): void {
        if (e.key === 'Escape' && visible.value) dismiss()
    }

    onMounted(() => document.addEventListener('keydown', onKeydown))
    onUnmounted(() => document.removeEventListener('keydown', onKeydown))
</script>

<style scoped>
    .wn-bg
    {
        position: fixed;
        inset: 0;
        z-index: 10;
        display: grid;
        place-items: center;
        background: rgba(0, 0, 0, 0.55);
    }

    .wn-modal
    {
        width: min(520px, calc(100vw - 20px));
        background: white;
        border-radius: 8px;
        padding: 24px 26px 20px;
        box-shadow: rgba(0, 0, 0, 0.3) 0px 19px 38px, rgba(0, 0, 0, 0.22) 0px 15px 12px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        font-size: 15px;
        color: rgb(45, 45, 45);
    }

    .wn-badge
    {
        align-self: flex-start;
        padding: 2px 10px;
        border-radius: 12px;
        background: #3da8ea26;
        color: #1f6a99;
        font-size: .75em;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: .04em;
    }

    .wn-title
    {
        font-size: 1.4em;
        font-weight: 700;
    }

    .wn-lead
    {
        color: rgb(80, 80, 80);
    }

    .wn-sample
    {
        border: 1px solid rgb(226, 226, 226);
        border-radius: 6px;
        font-size: .85em;
    }

    .wn-row
    {
        display: grid;
        grid-template-columns: 130px 1fr;
        align-items: center;
        padding: 7px 10px;
    }

    .wn-row + .wn-row
    {
        border-top: 1px solid rgb(235, 235, 235);
    }

    .wn-name
    {
        display: flex;
        align-items: center;
        gap: 6px;
    }

    .wn-count
    {
        font-size: .8em;
        padding: 0 6px;
        border-radius: 10px;
        background: #3da8ea26;
        color: #1f6a99;
    }

    .wn-chips
    {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
    }

    .wn-chip
    {
        padding: 2px 9px;
        border-radius: 14px;
        background: rgb(238, 238, 238);
        white-space: nowrap;
    }

    .wn-none
    {
        font-style: italic;
        color: rgb(110, 110, 110);
    }

    .wn-list
    {
        padding-left: 1.2em;
        display: flex;
        flex-direction: column;
        gap: 6px;
        font-size: .9em;
    }

    .wn-actions
    {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        padding-top: 4px;
    }

    .wn-btn-solid,
    .wn-btn-outline
    {
        padding: 7px 18px;
        border: 1px solid #3DA8EA;
        border-radius: 4px;
        cursor: pointer;
        font-size: .85em;
    }

    .wn-btn-solid
    {
        background: #3DA8EA;
        color: white;
    }

    .wn-btn-solid:hover
    {
        background: #3288bd;
    }

    .wn-btn-outline
    {
        background: transparent;
        color: #2f86bd;
    }

    .wn-btn-outline:hover
    {
        background: #3da8ea1a;
    }
</style>
