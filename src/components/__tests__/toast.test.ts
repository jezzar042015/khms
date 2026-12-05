import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { mount } from "@vue/test-utils";
import ToastHost from "../layouts/ToastHost.vue";
import { toasts, useToast } from "@/assets/utils/toast";
import uid from "@/assets/utils/uid";

describe('toast notifications', () => {
  beforeEach(() => { vi.useFakeTimers(); toasts.value = []; })
  afterEach(() => { vi.useRealTimers(); })

  test('shows a toast in the requested position and auto-dismisses it', async () => {
    const wrapper = mount(ToastHost)
    useToast().error('Something failed', { position: 'top-right', duration: 5000 })
    await wrapper.vm.$nextTick()

    const toast = wrapper.find('.toast-host--top-right .toast--error')
    expect(toast.text()).toContain('Something failed')

    vi.advanceTimersByTime(5000)
    expect(toasts.value).toHaveLength(0)
  })

  test('dismisses a toast on click', async () => {
    const wrapper = mount(ToastHost)
    useToast().success('Saved')
    await wrapper.vm.$nextTick()

    await wrapper.find('.toast--success').trigger('click')
    expect(toasts.value).toHaveLength(0)
  })
})

describe('uid', () => {
  test('generates 8-character alphanumeric ids', () => {
    for (let i = 0; i < 200; i++) expect(uid.generate()).toMatch(/^[0-9a-zA-Z]{8}$/)
  })
})
