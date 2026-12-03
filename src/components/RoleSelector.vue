<template>
    <div class="role-selector" ref="roleSelector">
        <div>
            <div class="pubname">{{ publisher.name || 'New publisher' }}</div>
            <div class="r-title">Assign Roles</div>
            <TransitionGroup name="role-list" tag="div" class="list">
                <div v-for="role in orderedRoles" :key="role.code"
                    :class="['role', { 'selected': role.selected, 'locked': role.locked }]"
                    :title="role.locked ? 'Default role' : (role.selected ? 'Click to remove' : 'Click to assign')"
                    @click.stop="toggleRole(role)">
                    <span class="icon">
                        <IconCheck v-if="role.selected" class="check" />
                        <IconPlus v-else />
                    </span>
                    <span>{{ role.display }}</span>
                </div>
            </TransitionGroup>
        </div>
    </div>
</template>

<script setup lang="ts">
    import type { Publisher } from '@/types/publisher';
    import type { PubRole } from '@/types/pubrole';
    import { computed, onMounted, onUnmounted, ref } from 'vue';
    import { usePublisherStore } from '@/stores/publisher';
    import { useViewStore } from '@/stores/views';
    import IconPlus from '@/components/icons/IconPlus.vue'
    import IconCheck from '@/components/icons/IconCheck.vue'

    const pubStore = usePublisherStore()
    const viewStore = useViewStore()
    const emit = defineEmits<{
        hideMe: []
        triggerOff: []
        addRole: [code: string]
        removeRole: [code: string]
    }>()

    // roles that can't be removed from a publisher (matches the row's chips)
    const LOCKED_ROLES = new Set(['demo'])

    const props = defineProps<{
        publisher: Publisher,
        triggered: boolean
    }>()

    const roleSelector = ref<HTMLElement>();

    type RoleOption = PubRole & { selected: boolean, locked: boolean }

    // Selected roles first, then the rest; each group keeps the library order.
    const orderedRoles = computed<RoleOption[]>(() => {
        const pubroles = props.publisher.roles
        const allRoles = [...pubStore.roles, ...specialRoles.value] as PubRole[]
        const options = allRoles.map(role => ({
            ...role,
            selected: pubroles.includes(role.code),
            locked: LOCKED_ROLES.has(role.code),
        }))
        return [...options.filter(r => r.selected), ...options.filter(r => !r.selected)]
    })

    const specialRoles = computed(() => {
        const specialRoles = pubStore.specialRoles
        const filtered = [];

        for (const role of specialRoles) {
            if (viewStore.cams && ['cam', 'intr'].includes(role.code))
                filtered.push(role)
        }
        return filtered
    })

    // The owning row decides whether to save right away (existing publisher)
    // or keep the change on the draft until it is added (new publisher).
    function toggleRole(role: RoleOption): void {
        if (role.locked) return
        if (role.selected) emit('removeRole', role.code)
        else emit('addRole', role.code)
    }

    function handleOutsideSelectorClick(event: Event): void {
        if (props.triggered) {
            emit("triggerOff");
            return;
        }

        if (roleSelector.value && !roleSelector.value.contains(event.target as HTMLElement)) {
            emit('hideMe')
        }
    };

    function adjustTransform() {
        if (roleSelector.value) {
            const rect = roleSelector.value.getBoundingClientRect();
            const viewportHeight = window.innerHeight;

            if (rect.top < viewportHeight / 3) {
                roleSelector.value.style.transform = 'translateY(0%)';
            } else if (rect.top < (viewportHeight * 2) / 3) {
                roleSelector.value.style.transform = 'translateY(-50%)';
            } else {
                roleSelector.value.style.transform = 'translateY(-90%)';
            }
        }
    }

    onMounted(() => {
        adjustTransform();
        document.addEventListener('click', handleOutsideSelectorClick);
        window.addEventListener('resize', adjustTransform);
    });

    onUnmounted(() => {
        document.removeEventListener('click', handleOutsideSelectorClick);
        window.removeEventListener('resize', adjustTransform);
    });
</script>

<style scoped>
    .role-selector
    {
        display: flex;
        padding: 15px 15px;
        flex-direction: column;
        position: absolute;
        height: auto;
        width: auto;
        min-height: 50px;
        min-width: 180px;
        z-index: 1;
        top: 0;
        left: calc(100% + 10px);
        background: white;
        box-shadow: rgba(0, 0, 0, 0.3) 0px 19px 38px, rgba(0, 0, 0, 0.22) 0px 15px 12px;
        color: rgb(54, 54, 54);
    }

    .pubname
    {
        padding: 2px 0 6px;
        font-size: 1.2em;
        text-wrap: nowrap;
        font-weight: 600;
    }

    .r-title
    {
        font-size: .9em;
        text-transform: uppercase;
        font-weight: 500;
    }

    .list
    {
        display: flex;
        gap: 5px;
        flex-direction: column;
        padding-top: 5px;
        width: 100%;
    }

    .role
    {
        display: flex;
        width: 100%;
        gap: 5px;
        align-items: center;
        padding: 4px 10px 4px 6px;
        background: #3da8ea18;
        border-radius: 20px;
        text-wrap: nowrap;
        transition: ease-in-out .1s;
        color: gray
    }

    .role:hover
    {
        background: #43a2ddc9;
        color: white;
    }

    .role:hover .icon svg
    {
        stroke: white;
        opacity: 1;
    }

    .icon
    {
        display: inline-flex;
    }

    .icon svg
    {
        height: 1.4em;
        opacity: .4;
        stroke: gray;
    }

    .role
    {
        cursor: pointer;
    }

    .role.selected
    {
        background: #3DA8EA;
        color: white;
        font-weight: 500;
    }

    .role.selected .icon svg.check
    {
        fill: white;
        stroke: none;
        opacity: 1;
        height: 1.1em;
        margin: 0 .15em;
    }

    .role.selected:not(.locked):hover
    {
        background: #2f86bd;
    }

    .role.locked
    {
        cursor: default;
        background: #3da8eab3;
    }

    .role-list-move
    {
        transition: transform .25s ease;
    }
</style>