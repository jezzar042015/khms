import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { prefs } from "@/assets/utils/prefs";
import { useCongregationStore } from "./congregation";
import { useEventStore } from "./events";
import { useFilesStore } from "./files";
import { useVisitStore } from "./visits";

export const useViewStore = defineStore('views', () => {

    type Views = 'welcome' | 'mwb' | 'pubs' | 'slips' | 'history'
    const view = ref<Views>('welcome')
    const popUpAlert = ref(false)
    const cams = ref(false)
    const survey = ref(false)
    const help = ref(false)

    const congStore = useCongregationStore()
    const visitStore = useVisitStore()
    const eventStore = useEventStore()
    const fileStore = useFilesStore()

    const displayFilters = ref<Record<string, string>>({
        "**": "All Parts",
        "ca": "Chairman Assignments",
        "ta": "Treasure Assignments",
        "sa": "Student Assignments",
        "lc": "Living as Christians Assignments",
        "pa": "Prayer Assignments",
    })

    const currentDisplayFilter = ref('**')
    
    const welcomePage = computed<boolean>(() => {
        return view.value == 'welcome'
    })

    const mwbTemplate = computed<boolean>(() => {
        return view.value == "mwb"
    });

    const pubsList = computed<boolean>(() => {
        return view.value == "pubs"
    });

    const assignmentSlips = computed<boolean>(() => {
        return view.value == "slips"
    });

    const historyReport = computed<boolean>(() => {
        return view.value == "history"
    });

    function setView(viewName: Views): void {
        view.value = viewName
    }

    function setPopAlert(show: boolean) {
        popUpAlert.value = show
    }

    function exitSurvey() {
        survey.value = false
    }

    async function init(): Promise<boolean> {
        const congname = congStore.congregation.name
        const lang = congStore.congregation.lang
        const classId = congStore.congregation.classId

        if (!congname || (!lang && !classId)) {
            setView("welcome")
        } else {
            setView("mwb")
        }

        await prefs.read()

        return !welcomePage.value
    }

    async function exitWelcome(): Promise<void> {
        setView("mwb")
        await visitStore.loadLocal();
        await eventStore.loadLocal();
        await fileStore.loadFiles();
        await fileStore.loadMonthTemplate();
    }

    return {
        welcomePage, mwbTemplate,
        pubsList, assignmentSlips, historyReport,
        displayFilters,currentDisplayFilter,
        init, exitWelcome,
        setView, popUpAlert, setPopAlert, cams,
        survey, help, exitSurvey,

    }
})