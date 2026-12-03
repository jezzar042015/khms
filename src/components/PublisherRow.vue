<template>
    <div :class="['row', 'grid-col', { 'draft': isNewPub, 'just-added': highlight }]" :data-pub-id="publisher.id">
        <div class="name-cell">
            <span class="remove-pub" v-if="!isNewPub" @click="requestDelete">
                <IconMinus />
            </span>
            <input v-if="isNewPub" ref="nameInput" type="text" placeholder="Add publisher here" aria-label="New publisher name"
                v-model="publisher.name" @input="duplicateWarned = false" @keydown.enter.prevent="commitDraft"
                @keydown.esc.prevent="clearDraft">
            <input v-else type="text" aria-label="Publisher name" v-model="publisher.name" @blur="upsert" @keyup.enter="upsert">
        </div>
        <div class="roles">
            <span class="add-role" @click="showRoleSelector">
                <IconPlus />
                <RoleSelector v-if="roleSelectorDisplay" :publisher="publisher" :triggered="hasTriggeredSelector"
                    @hide-me="hideRoleSelector" @trigger-off="turnOffTrigger" @add-role="addRole" @remove-role="removeRole" />
            </span>
            <span :class="['role', { 'demo': role.code == 'demo' }]" v-for="role in rolesDisplay" :key="role.code">
                {{ role.display }}
                <span class="remove-role" v-if="role.code != 'demo'" @click="removeRole(role.code)">
                    <IconMinus />
                </span>
            </span>
            <template v-if="isNewPub && hasDraftName">
                <span class="draft-actions">
                    <button class="add-btn" @click="commitDraft">{{ duplicateWarned ? 'Add anyway' : 'Add' }}</button>
                    <span class="hint" v-if="!duplicateWarned">Enter to add · Esc to clear</span>
                    <span class="warn" v-else>"{{ publisher.name.trim() }}" is already in the list.</span>
                </span>
            </template>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { computed, nextTick, ref } from 'vue';
    import { usePublisherStore } from '@/stores/publisher';
    import { useViewStore } from '@/stores/views';
    import type { Publisher } from '@/types/publisher';

    import IconMinus from '@/components/icons/IconMinus.vue'
    import IconPlus from '@/components/icons/IconPlus.vue'
    import RoleSelector from '@/components/RoleSelector.vue'

    const roleSelectorDisplay = ref(false);

    const { pub, highlight = false } = defineProps<{
        pub: Publisher
        highlight?: boolean
    }>();

    const emits = defineEmits<{
        'request-remove': [pub: Publisher]
        'added': [id: string]
    }>();

    const nameInput = ref<HTMLInputElement>();
    const duplicateWarned = ref(false);

    const hasTriggeredSelector = ref(false);
    const pubStore = usePublisherStore();
    const viewStore = useViewStore();

    const publisher = ref<Publisher>({
        id: pub.id,
        name: pub.name,
        roles: pub.roles
    });

    const isNewPub = computed<boolean>(() => typeof publisher.value.id === 'undefined');
    const hasDraftName = computed<boolean>(() => publisher.value.name.trim().length > 0);

    const rolesDisplay = computed<{ code: string, display: string }[]>(() => {
        const pubRoles = publisher.value.roles

        if (!pubRoles) return []
        const displays = []

        for (const code of pubRoles) {
            const role = rolesLibrary.value.find(r => r.code == code)
            if (role) displays.push({
                code: code,
                display: role.display
            })
        }

        return displays
    })

    const rolesLibrary = computed(() => {
        const specialRoles = pubStore.specialRoles
        const filtered = [];

        for (const role of specialRoles) {
            if (viewStore.cams && ['cam', 'intr'].includes(role.code))
                filtered.push(role)
        }

        return [...pubStore.roles, ...filtered]
    })

    function requestDelete() {
        emits('request-remove', publisher.value)
    }

    function showRoleSelector(): void {
        hasTriggeredSelector.value = true;
        roleSelectorDisplay.value = true;
    }

    function hideRoleSelector(): void {
        roleSelectorDisplay.value = false;
    }

    function turnOffTrigger(): void {
        hasTriggeredSelector.value = false;
    }

    // Existing publishers: name edits save on blur / Enter.
    async function upsert(): Promise<void> {
        if (isNewPub.value) return
        await pubStore.upsert(publisher.value)
    }

    function newDraft(): Publisher {
        return { name: '', roles: ['demo'] }
    }

    function isDuplicateName(name: string): boolean {
        const target = name.toLowerCase()
        return pubStore.publishers.some(p => (p.name ?? '').trim().toLowerCase() === target)
    }

    // New publisher: only saved here, together with any roles picked on the draft.
    async function commitDraft(): Promise<void> {
        const name = publisher.value.name.trim()
        if (!name) return

        if (isDuplicateName(name) && !duplicateWarned.value) {
            duplicateWarned.value = true
            return
        }

        const toAdd: Publisher = { name, roles: [...publisher.value.roles] }
        const mode = await pubStore.upsert(toAdd)
        if (mode !== 'insert' || !toAdd.id) return

        emits('added', toAdd.id)
        clearDraft()
    }

    function clearDraft(): void {
        publisher.value = newDraft()
        duplicateWarned.value = false
        roleSelectorDisplay.value = false
        void nextTick(() => nameInput.value?.focus())
    }

    async function addRole(roleCode: string): Promise<void> {
        if (publisher.value.roles.includes(roleCode)) return
        publisher.value.roles = [...publisher.value.roles, roleCode]
        if (!isNewPub.value) await pubStore.upsert(publisher.value)
    }

    async function removeRole(roleCode: string): Promise<void> {
        publisher.value.roles = publisher.value.roles.filter(r => r !== roleCode)
        if (!isNewPub.value) await pubStore.upsert(publisher.value)
    }



</script>

<style scoped>
    .row
    {
        min-height: 2.3em;
        height: auto;
        font-size: .9em;
        padding: 2.5px 2.5px 2.5px 1.25em;
        border-bottom: 1px solid rgb(221, 221, 221);
        overflow: visible;
        position: relative;
    }

    .row input
    {
        width: 100%;
        padding: 3.5px 8px;
        border: none;
        outline: none;
        font-size: 1em;
        align-items: center;
    }

    .roles
    {
        display: inline-flex;
        flex-wrap: wrap;
        width: auto;
        gap: 4px;
        align-items: center;
        position: relative;
    }

    .role
    {
        display: inline-flex;
        gap: 3px;
        padding: 3px 10px 3px 10px;
        font-size: .80em;
        border: none;
        border-radius: 14px;
        background: rgb(238, 238, 238);
        color: rgb(107, 107, 107);
        cursor: pointer;
        user-select: none;
    }

    .add-role
    {
        display: inline-flex;
        padding: 2px;
        border-radius: 14px;
        font-size: .80em;
        background: rgb(238, 238, 238);
        cursor: pointer;
        transition: ease-in-out 2s;
        position: relative;
    }

    .add-role svg
    {
        height: 1.5em;
        opacity: .4;
        stroke: gray;
    }

    .remove-role
    {
        display: none;
        background: rgba(255, 211, 211, 0.616);
        border-radius: 50%;
        transition: ease-in .3s;
    }

    .remove-role svg
    {
        height: 1.3em;
        stroke: #ffff;
    }

    .role:hover .remove-role
    {
        display: flex;
    }

    .role:not(.demo):hover
    {
        padding-right: 4px;
    }

    .remove-role:hover
    {
        background: orangered;
    }

    .remove-pub
    {
        display: none;
        position: absolute;
        background: rgba(255, 68, 0, 0.151);
        left: 0;
        top: 5px;
        border-radius: 100%;
        cursor: pointer;
        transition: all .2s;
    }

    .remove-pub svg
    {
        height: 1.3em;
        stroke: #ffff;
    }

    .row:hover div .remove-pub
    {
        display: inline-flex;
    }

    .remove-pub:hover
    {
        background: rgba(255, 68, 0, 0.616);
    }

    .draft
    {
        background: #3da8ea0d;
    }

    .draft-actions
    {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        margin-left: 6px;
    }

    .add-btn
    {
        padding: 3px 14px;
        font-size: .85em;
        border: none;
        border-radius: 4px;
        background: #3DA8EA;
        color: white;
        cursor: pointer;
    }

    .add-btn:hover
    {
        background: #3288bd;
    }

    .hint
    {
        font-size: .78em;
        color: rgb(110, 110, 110);
    }

    .warn
    {
        font-size: .8em;
        color: #b45309;
    }

    .just-added
    {
        animation: just-added 2.5s ease-out;
    }

    @keyframes just-added
    {
        0%,
        40%
        {
            background: #3da8ea40;
        }

        100%
        {
            background: transparent;
        }
    }
</style>