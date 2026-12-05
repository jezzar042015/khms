<template>
    <div id="history-report">
        <div class="content">
            <div class="header">
                <div class="header-main">
                    <div class="flex-row gap-3">
                        <div class="page-name">Assignment History</div>
                        <div>
                            <input type="search" id="filter" v-model="filter" placeholder="Filter Publishers"
                                aria-label="Filter publishers">
                        </div>
                    </div>
                    <div class="flex-row gap-1">
                        <button class="btn-outline" @click="toSlips">S-89 Slips</button>
                        <button class="btn-solid" @click="toSchedules">Schedules</button>
                    </div>
                </div>

                <div class="toolbar">
                    <div class="tabs" role="tablist">
                        <button v-for="t in tabs" :key="t.code" role="tab" :aria-selected="tab === t.code"
                            :class="['tab', { 'active': tab === t.code }]" @click="tab = t.code">
                            {{ t.display }}
                        </button>
                    </div>
                    <label class="sorter">
                        <span>Sort by</span>
                        <select v-model="sortBy">
                            <option value="fewest">Fewest parts</option>
                            <option value="name">Name</option>
                            <option value="longest">Longest without a part</option>
                            <option value="most">Most parts</option>
                        </select>
                    </label>
                </div>

                <div class="grid-col col-headers">
                    <div class="col-header">Publishers name</div>
                    <div class="col-header">Weeks with a part <span class="hint">(latest 5 in the last 6 months, plus upcoming)</span></div>
                </div>
            </div>

            <div class="list-holder">
                <div class="row grid-col" v-for="row in rows" :key="row.id">
                    <div class="name">
                        {{ row.name }}
                        <span class="count" v-if="row.weeks.length">{{ row.weeks.length }}</span>
                    </div>
                    <div class="weeks">
                        <template v-if="row.weeks.length">
                            <span class="more" v-if="row.hidden"
                                :title="`${row.hidden} earlier part(s) in the last 6 months not shown`">
                                +{{ row.hidden }} earlier
                            </span>
                            <span class="week" v-for="w in row.past" :key="w">{{ weekLabel(w) }}</span>
                            <span class="week upcoming" v-for="w in row.upcoming" :key="w" title="Upcoming">
                                {{ weekLabel(w) }}
                            </span>
                        </template>
                        <span v-else class="none">None in the last 6 months</span>
                    </div>
                </div>
                <div v-if="rows.length === 0" class="empty">
                    No publishers to show.
                    <span v-if="filter">Try clearing the filter.</span>
                    <span v-else>Assign the "{{ currentTabDisplay }}" role to publishers on the Publishers list.</span>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
    import { computed, onMounted, ref } from 'vue';
    import { usePublisherStore } from '@/stores/publisher';
    import { useAssignmentHistoryStore } from '@/stores/assignment-history';
    import { useViewStore } from '@/stores/views';

    type Tab = 'br' | 'ayfm'
    type SortBy = 'fewest' | 'name' | 'longest' | 'most'

    interface HistoryRow {
        id: string
        name: string
        weeks: string[] // weeks in the window plus upcoming, "YYYYMM.w", oldest first
        past: string[] // the most recent MAX_PAST past weeks, oldest first
        upcoming: string[] // this week and later, all of them, oldest first
        hidden: number // past weeks in the window not shown
    }

    // Display limits only: the stored assignments are never touched.
    const WINDOW_MONTHS = 6
    const MAX_PAST = 5

    const pubStore = usePublisherStore()
    const historyStore = useAssignmentHistoryStore()
    const viewStore = useViewStore()

    const tabs: { code: Tab, display: string, roles: string[] }[] = [
        { code: 'br', display: 'Bible Reading', roles: ['br'] },
        { code: 'ayfm', display: 'Apply Yourself (Students)', roles: ['demo', 'talk'] },
    ]

    const tab = ref<Tab>('br')
    const sortBy = ref<SortBy>('fewest')
    const filter = ref('')

    const currentTabDisplay = computed(() => tabs.find(t => t.code === tab.value)?.display ?? '')

    const rows = computed<HistoryRow[]>(() => {
        const current = tabs.find(t => t.code === tab.value)!
        const history = tab.value === 'br' ? historyStore.bibleReaders : historyStore.ayfmStudents
        const term = filter.value.trim().toLowerCase()
        const cutoff = windowStart()
        const thisWeek = currentWeekStart()

        const list: HistoryRow[] = []
        for (const pub of pubStore.publishers) {
            if (!pub.id) continue
            const weeks = history[pub.id] ?? []
            // eligible for this part, or has had it before (e.g. role since removed)
            const eligible = pub.roles.some(r => current.roles.includes(r))
            if (!eligible && weeks.length === 0) continue
            if (term && !pub.name.toLowerCase().includes(term)) continue

            const recent = [...new Set(weeks)]
                .filter(w => weekStart(w) >= cutoff)
                .sort((a, b) => a.localeCompare(b))

            const past = recent.filter(w => weekStart(w) < thisWeek)
            const upcoming = recent.filter(w => weekStart(w) >= thisWeek)
            const shownPast = past.slice(-MAX_PAST)

            list.push({
                id: pub.id,
                name: pub.name,
                weeks: recent,
                past: shownPast,
                upcoming,
                hidden: past.length - shownPast.length,
            })
        }

        return list.sort(compareRows)
    })

    function windowStart(): Date {
        const d = new Date()
        d.setHours(0, 0, 0, 0)
        d.setMonth(d.getMonth() - WINDOW_MONTHS)
        return d
    }

    // start of the week containing today, on the same day 1/8/15/22/29 grid as weekStart
    function currentWeekStart(): Date {
        const d = new Date()
        return new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDate() - 1) % 7))
    }

    // "202611.2" -> approximate start of that week (Nov 8, 2026)
    function weekStart(weekId: string): Date {
        const [period, week] = weekId.split('.')
        const year = Number(period.slice(0, 4))
        const month = Number(period.slice(4, 6))
        const w = Number(week) || 1
        return new Date(year, month - 1, 1 + (w - 1) * 7)
    }

    function compareRows(a: HistoryRow, b: HistoryRow): number {
        if (sortBy.value === 'fewest') {
            // fewest parts first, ties broken by name below
            if (a.weeks.length !== b.weeks.length) return a.weeks.length - b.weeks.length
        } else if (sortBy.value === 'longest') {
            // never assigned first, then the oldest last-assignment
            const lastA = a.weeks[a.weeks.length - 1] ?? ''
            const lastB = b.weeks[b.weeks.length - 1] ?? ''
            if (lastA !== lastB) return lastA.localeCompare(lastB)
        } else if (sortBy.value === 'most') {
            if (a.weeks.length !== b.weeks.length) return b.weeks.length - a.weeks.length
        }
        return a.name.localeCompare(b.name)
    }

    const monthFormatter = new Intl.DateTimeFormat('en', { month: 'short' })

    // "202611.1" -> "Nov 2026 week 1"
    function weekLabel(weekId: string): string {
        const [period, week] = weekId.split('.')
        const year = Number(period.slice(0, 4))
        const month = Number(period.slice(4, 6))
        if (!year || !month) return weekId
        const mmm = monthFormatter.format(new Date(year, month - 1, 1))
        return `${mmm} ${year} week ${week}`
    }

    function toSchedules(): void {
        viewStore.setView('mwb')
    }

    function toSlips(): void {
        viewStore.setView('slips')
    }

    // assignments may have changed since the app loaded
    onMounted(() => {
        void historyStore.read()
    })
</script>

<style scoped>
    #history-report
    {
        height: 100%;
        width: 100%;
        overflow: hidden;
        display: flex;
        justify-content: center;
        font-size: 16px;
    }

    .content
    {
        display: flex;
        flex-direction: column;
        max-width: 1080px;
        padding: 30px 50px;
        width: 80%;
        height: 100%;
        box-shadow: 6px 0 4px -4px #999, -6px 0 4px -4px #999;
    }

    .header
    {
        display: flex;
        flex-direction: column;
        gap: 14px;
        border-bottom: 3px solid rgb(226, 226, 226);
    }

    .header-main,
    .toolbar
    {
        display: flex;
        justify-content: space-between;
        align-items: center;
    }

    .flex-row
    {
        display: flex;
        align-items: center;
    }

    .gap-3
    {
        gap: 3em;
    }

    .gap-1
    {
        gap: .6em;
    }

    .page-name
    {
        font-weight: 700;
        font-size: 1.5em;
        position: relative;
    }

    .page-name::before
    {
        content: "";
        height: 15px;
        width: 90%;
        background-color: #3da8ea7a;
        display: flex;
        position: absolute;
        z-index: -1;
        right: 4px;
        bottom: 0px;
    }

    #filter
    {
        border: 1px solid rgb(185, 185, 185);
        padding: 6px 10px;
        border-radius: 6px;
        outline: none;
    }

    .btn-solid,
    .btn-outline
    {
        padding: 6px 20px;
        border: 1px solid #3DA8EA;
        border-radius: 4px;
        cursor: pointer;
        font-size: .85em;
    }

    .btn-solid
    {
        background: #3DA8EA;
        color: white;
    }

    .btn-outline
    {
        background: transparent;
        color: #2f86bd;
    }

    .btn-outline:hover
    {
        background: #3DA8EA;
        color: white;
    }

    .tabs
    {
        display: flex;
        gap: 4px;
    }

    .tab
    {
        padding: 6px 14px;
        border: none;
        border-radius: 16px;
        background: rgb(238, 238, 238);
        color: rgb(90, 90, 90);
        cursor: pointer;
        font-size: .85em;
    }

    .tab.active
    {
        background: #3DA8EA;
        color: white;
        font-weight: 500;
    }

    .sorter
    {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: .85em;
        color: rgb(90, 90, 90);
    }

    .sorter select
    {
        padding: 4px 8px;
        border: 1px solid rgb(185, 185, 185);
        border-radius: 4px;
        outline: none;
    }

    .grid-col
    {
        display: grid;
        grid-template-columns: 240px 1fr;
    }

    .col-headers
    {
        padding: 4px 10px 8px;
    }

    .col-header
    {
        font-size: .9em;
    }

    .list-holder
    {
        flex: 1;
        overflow-y: auto;
        overflow-x: hidden;
    }

    .row
    {
        min-height: 2.3em;
        padding: 6px 10px;
        border-bottom: 1px solid rgb(221, 221, 221);
        font-size: .9em;
        align-items: center;
    }

    .row:hover
    {
        background: #3da8ea0d;
    }

    .name
    {
        display: flex;
        align-items: center;
        gap: 8px;
    }

    .count
    {
        font-size: .75em;
        min-width: 1.6em;
        padding: 0 6px;
        text-align: center;
        border-radius: 10px;
        background: #3da8ea26;
        color: #1f6a99;
    }

    .weeks
    {
        display: flex;
        flex-wrap: wrap;
        gap: 4px;
    }

    .week
    {
        padding: 3px 10px;
        font-size: .8em;
        border-radius: 14px;
        background: rgb(238, 238, 238);
        color: rgb(70, 70, 70);
        white-space: nowrap;
    }

    .hint
    {
        font-size: .85em;
        color: rgb(120, 120, 120);
    }

    .week.upcoming
    {
        background: #3da8ea26;
        color: #1f6a99;
        font-weight: 500;
    }

    .more
    {
        padding: 3px 4px;
        font-size: .8em;
        color: rgb(120, 120, 120);
        white-space: nowrap;
    }

    .none
    {
        font-size: .85em;
        font-style: italic;
        color: rgb(120, 120, 120);
    }

    .empty
    {
        padding: 30px 10px;
        text-align: center;
        color: rgb(110, 110, 110);
        display: flex;
        flex-direction: column;
        gap: 4px;
    }
</style>
