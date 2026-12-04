import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { createVuetify } from 'vuetify';
import * as components from 'vuetify/components';
import * as directives from 'vuetify/directives';
import RemoteServices from '@/services/RemoteServices';
import { useStore } from '@/store';
import { LlmSettingsView } from '@/models/admin/LlmSettings';
import { TeacherApiKeys } from '@/models/management/generation/TeacherApiKeys';

vi.mock('@/store', () => ({ useStore: vi.fn() }));

globalThis.visualViewport = { width: 1024, height: 768, addEventListener: vi.fn(), removeEventListener: vi.fn(), offsetLeft: 0, offsetTop: 0, pageLeft: 0, pageTop: 0, scale: 1 } as any;
globalThis.ResizeObserver = class { observe() { } unobserve() { } disconnect() { } } as any;
globalThis.IntersectionObserver = class { observe() { } unobserve() { } disconnect() { } } as any;
import LlmSettingsViewPage from '@/views/admin/LlmSettingsView.vue';

const settingsView = (): LlmSettingsView => ({
  settings: {
    primary: { provider: 'nvidia_nim', model: 'nvidia/nemotron-3-ultra-550b-a55b' },
    fallbacks: [{ provider: 'ollama', model: 'llama3.1:8b' }],
    teacherModels: [],
    ollamaBaseUrl: 'http://ollama:11434',
    ollamaContextLength: null,
    ollamaThinking: 'default',
    timeout: 120,
    thinking: false,
    maxRetries: 2,
    discussionSuggestions: true,
    contextChars: 12000,
  },
  keys: { ollama: true, nvidia_nim: true, openai: false, anthropic: false },
  providers: ['ollama', 'openai', 'anthropic', 'nvidia_nim'],
  defaultModels: { ollama: 'llama3.1:8b', openai: 'gpt-4o-mini', anthropic: 'claude-sonnet-5', nvidia_nim: 'nvidia/nemotron-3-ultra-550b-a55b' },
});

const siteKeys = (given: string[] = []): TeacherApiKeys => ({
  available: true,
  keys: given.map((provider) => ({ provider, name: provider === 'gemini' ? 'Google Gemini' : provider, lastFour: '9876', updatedAt: null })),
  providers: [
    { id: 'gemini', name: 'Google Gemini' },
    { id: 'groq', name: 'Groq' },
    { id: 'nvidia_nim', name: 'NVIDIA NIM' },
  ],
});

describe('LlmSettingsView', () => {
  let store: any;

  beforeEach(() => {
    store = { setLoading: vi.fn(), clearLoading: vi.fn(), setError: vi.fn() };
    (useStore as any).mockReturnValue(store);
    vi.spyOn(RemoteServices, 'getLlmSettings').mockResolvedValue(settingsView());
    vi.spyOn(RemoteServices, 'getSiteApiKeys').mockResolvedValue(siteKeys());
    vi.spyOn(RemoteServices, 'getOllamaModels').mockResolvedValue({ models: ['llama3.1:8b'], pulls: {}, error: null });
    vi.spyOn(RemoteServices, 'getProviderModels').mockImplementation(async (provider: string) =>
      provider === 'nvidia_nim'
        ? { provider, models: ['meta/llama-3.3-70b-instruct', 'nvidia/nemotron-3-ultra-550b-a55b'], error: null }
        : { provider, models: [], error: `NoApiKey: no API key for ${provider}` }
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  const mountPage = async () => {
    const wrapper = mount(LlmSettingsViewPage, { global: { plugins: [createVuetify({ components, directives })] } });
    await flushPromises();
    return wrapper;
  };

  const vm = (wrapper: any) => wrapper.vm as any;
  const saveButton = (wrapper: any) => wrapper.find('[data-cy="SaveLlmSettings"]');

  test('shows the main model, the fallbacks and the Ollama models; nothing to save yet', async () => {
    const wrapper = await mountPage();

    expect(wrapper.findAll('[data-cy="LlmModelRow"]')).toHaveLength(2);
    expect(wrapper.findAll('[data-cy="OllamaModel"]').map((chip) => chip.text())).toEqual(['llama3.1:8b']);
    expect(wrapper.text()).toContain('never shown');
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined();
  });

  test('the page is in sections, each with a one-line summary, and a sentence says who writes the questions', async () => {
    const wrapper = await mountPage();

    const titles = wrapper.findAll('.v-expansion-panel-title').map((title) => title.text());
    expect(titles).toHaveLength(5);
    expect(titles[0]).toContain('1. Providers and API keys');
    expect(titles[0]).toContain('2 providers ready');
    expect(titles[1]).toContain('Main: NVIDIA NIM / nvidia/nemotron-3-ultra-550b-a55b, 1 fallback');
    expect(titles[2]).toContain('None listed');
    expect(titles[3]).toContain('1 model installed');
    const summary = wrapper.find('[data-cy="LlmSummary"]').text();
    expect(summary).toContain('Questions are written by NVIDIA NIM / nvidia/nemotron-3-ultra-550b-a55b');
    expect(summary).toContain('1 other model takes over');
    expect(summary).toContain('Teachers cannot pick another model');
  });

  test('the keys and the models are open at first and the rest is closed', async () => {
    const wrapper = await mountPage();

    expect(vm(wrapper).openPanels).toEqual([0, 1]);
    const open = wrapper.findAll('.v-expansion-panel').map((panel) => panel.classes().includes('v-expansion-panel--active'));
    expect(open).toEqual([true, true, false, false, false]);
  });

  test('a provider without a key says where to give one', async () => {
    const wrapper = await mountPage();

    vm(wrapper).draft.fallbacks[0] = { provider: 'openai', model: 'gpt-4o-mini' };
    await flushPromises();

    expect(wrapper.find('[data-cy="MissingKey"]').text()).toContain('1. Providers and API keys');
  });

  test('each provider in use offers the models it lists, read once', async () => {
    const wrapper = await mountPage();

    expect(RemoteServices.getProviderModels).toHaveBeenCalledTimes(1);
    expect(RemoteServices.getProviderModels).toHaveBeenCalledWith('nvidia_nim', false);
    expect(vm(wrapper).modelsOf('nvidia_nim')).toEqual(['meta/llama-3.3-70b-instruct', 'nvidia/nemotron-3-ultra-550b-a55b']);
    expect(vm(wrapper).modelsOf('ollama')).toEqual(['llama3.1:8b']);
    expect(wrapper.text()).toContain('2 models from NVIDIA NIM');
  });

  test('a provider whose list cannot be read says why, and the list can be read again', async () => {
    const wrapper = await mountPage();

    vm(wrapper).draft.fallbacks[0] = { provider: 'anthropic', model: 'claude-sonnet-5' };
    await flushPromises();
    expect(wrapper.text()).toContain('Could not read the models of Anthropic');

    await wrapper.findAll('[data-cy="RefreshModels"]')[0].trigger('click');
    await flushPromises();
    expect(RemoteServices.getProviderModels).toHaveBeenLastCalledWith('nvidia_nim', true);
  });

  test('a model that is not in the provider\'s list is pointed out', async () => {
    const wrapper = await mountPage();

    vm(wrapper).draft.primary = { provider: 'nvidia_nim', model: 'nvidia/nemotron-3-super-120b-a12b' };
    await flushPromises();

    expect(wrapper.text()).toContain('may have been withdrawn');
  });

  test('saving sends the changed settings', async () => {
    const save = vi.spyOn(RemoteServices, 'saveLlmSettings').mockImplementation(async (settings) => ({ ...settingsView(), settings }));
    const wrapper = await mountPage();

    vm(wrapper).draft.primary = { provider: 'ollama', model: 'qwen3:4b' };
    vm(wrapper).draft.timeout = 600;
    await flushPromises();
    await saveButton(wrapper).trigger('click');
    await flushPromises();

    expect(save.mock.calls[0][0]).toEqual(expect.objectContaining({ primary: { provider: 'ollama', model: 'qwen3:4b' }, timeout: 600 }));
    expect(vm(wrapper).dirty).toBe(false);
  });

  test('the models teachers may pick are added, checked like the others and sent with the settings', async () => {
    const save = vi.spyOn(RemoteServices, 'saveLlmSettings').mockResolvedValue(settingsView());
    const wrapper = await mountPage();

    await wrapper.find('[data-cy="AddTeacherModel"]').trigger('click');
    await flushPromises();
    expect(vm(wrapper).draft.teacherModels).toEqual([{ provider: 'nvidia_nim', model: 'nvidia/nemotron-3-ultra-550b-a55b' }]);

    vm(wrapper).draft.teacherModels[0] = { provider: 'nvidia_nim', model: '' };
    await flushPromises();
    expect(wrapper.find('[data-cy="SaveProblems"]').text()).toContain('Model teachers can pick 1: pick or type a model');

    vm(wrapper).draft.teacherModels[0] = { provider: 'nvidia_nim', model: 'meta/llama-3.3-70b-instruct' };
    await flushPromises();
    await saveButton(wrapper).trigger('click');
    await flushPromises();

    expect(save.mock.calls[0][0].teacherModels).toEqual([{ provider: 'nvidia_nim', model: 'meta/llama-3.3-70b-instruct' }]);
  });

  test('a model teachers may pick can be taken off the list again', async () => {
    const wrapper = await mountPage();
    await wrapper.find('[data-cy="AddTeacherModel"]').trigger('click');
    await flushPromises();

    await wrapper.find('[data-cy="RemoveTeacherModel"]').trigger('click');

    expect(vm(wrapper).draft.teacherModels).toEqual([]);
  });

  test('a provider without its API key cannot be saved and says why', async () => {
    const wrapper = await mountPage();

    vm(wrapper).draft.fallbacks[0] = { provider: 'openai', model: 'gpt-4o-mini' };
    await flushPromises();

    expect(wrapper.find('[data-cy="MissingKey"]').text()).toContain('OpenAI');
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-cy="SaveProblems"]').text()).toContain('Fallback 1: there is no API key for OpenAI');
  });

  test('a disabled Save says what is wrong, and says nothing when there is nothing to save', async () => {
    const wrapper = await mountPage();
    expect(wrapper.find('[data-cy="SaveProblems"]').exists()).toBe(false);

    vm(wrapper).draft.primary = { provider: 'nvidia_nim', model: '' };
    await flushPromises();

    expect(saveButton(wrapper).attributes('disabled')).toBeDefined();
    expect(wrapper.find('[data-cy="SaveProblems"]').text()).toContain('Main model: pick or type a model');

    vm(wrapper).draft.primary = { provider: 'nvidia_nim', model: 'meta/llama-3.3-70b-instruct' };
    await flushPromises();

    expect(wrapper.find('[data-cy="SaveProblems"]').exists()).toBe(false);
    expect(saveButton(wrapper).attributes('disabled')).toBeUndefined();
  });

  test('values out of range or a bad address cannot be saved', async () => {
    const wrapper = await mountPage();

    for (const change of [{ timeout: 1 }, { maxRetries: 9 }, { contextChars: 10 }, { ollamaBaseUrl: 'ollama:11434' }]) {
      vm(wrapper).draft = { ...settingsView().settings, ...change };
      await flushPromises();
      expect(saveButton(wrapper).attributes('disabled')).toBeDefined();
    }
  });

  test('the Ollama context window and thinking are sent, and a window too small for the prompt is pointed out', async () => {
    const save = vi.spyOn(RemoteServices, 'saveLlmSettings').mockImplementation(async (settings) => ({ ...settingsView(), settings }));
    const wrapper = await mountPage();

    vm(wrapper).setContextLength('4096');
    vm(wrapper).draft.ollamaThinking = 'off';
    await flushPromises();
    // 12000 characters of material ~ 4900 tokens with the instructions, and Ollama is a fallback
    expect(wrapper.find('[data-cy="ContextTooSmall"]').exists()).toBe(true);

    vm(wrapper).draft.contextChars = 6000;
    await flushPromises();
    expect(wrapper.find('[data-cy="ContextTooSmall"]').exists()).toBe(false);

    await saveButton(wrapper).trigger('click');
    await flushPromises();
    expect(save.mock.calls[0][0]).toEqual(expect.objectContaining({ ollamaContextLength: 4096, ollamaThinking: 'off' }));
  });

  test('an empty context window keeps the server default and a window out of range cannot be saved', async () => {
    const wrapper = await mountPage();

    vm(wrapper).setContextLength('100');
    await flushPromises();
    expect(saveButton(wrapper).attributes('disabled')).toBeDefined();

    vm(wrapper).setContextLength('');
    await flushPromises();
    expect(vm(wrapper).draft.ollamaContextLength).toBeNull();
  });

  test('fallbacks are added, reordered and removed', async () => {
    const wrapper = await mountPage();

    await wrapper.find('[data-cy="AddFallback"]').trigger('click');
    expect(vm(wrapper).draft.fallbacks.map((f: any) => f.provider)).toEqual(['ollama', 'nvidia_nim']);

    vm(wrapper).moveFallback(1, -1);
    expect(vm(wrapper).draft.fallbacks.map((f: any) => f.provider)).toEqual(['nvidia_nim', 'ollama']);

    vm(wrapper).removeFallback(0);
    expect(vm(wrapper).draft.fallbacks.map((f: any) => f.provider)).toEqual(['ollama']);
  });

  test('a model is downloaded to Ollama and the page keeps asking until it is there', async () => {
    vi.useFakeTimers();
    vi.spyOn(RemoteServices, 'pullOllamaModel').mockResolvedValue({ models: [], pulls: { 'qwen3:4b': 'downloading' }, error: null });
    const wrapper = await mountPage();
    const list = RemoteServices.getOllamaModels as any;
    list.mockResolvedValue({ models: ['llama3.1:8b', 'qwen3:4b'], pulls: { 'qwen3:4b': 'done' }, error: null });

    vm(wrapper).modelToPull = ' qwen3:4b ';
    await flushPromises();
    await wrapper.find('[data-cy="PullModel"]').trigger('click');
    await flushPromises();

    expect(RemoteServices.pullOllamaModel).toHaveBeenCalledWith('qwen3:4b');
    expect(wrapper.find('[data-cy="PullState"]').text()).toContain('downloading');

    await vi.advanceTimersByTimeAsync(5000);

    expect(wrapper.find('[data-cy="PullState"]').text()).toContain('downloaded');
    expect(wrapper.findAll('[data-cy="OllamaModel"]').map((chip) => chip.text())).toEqual(['llama3.1:8b', 'qwen3:4b']);
  });

  test('an Ollama server that does not answer is shown as a warning, not an error', async () => {
    (RemoteServices.getOllamaModels as any).mockResolvedValue({ models: [], pulls: {}, error: 'ConnectError: connection refused' });

    const wrapper = await mountPage();

    expect(wrapper.find('[data-cy="OllamaError"]').text()).toContain('connection refused');
    expect(store.setError).not.toHaveBeenCalled();
  });

  test('a model can be tried, and a model that does not answer says why', async () => {
    vi.spyOn(RemoteServices, 'testLlmModel')
      .mockResolvedValueOnce({ ok: true, seconds: 1.2, reply: '{"ok": true}', error: null })
      .mockResolvedValueOnce({ ok: false, seconds: 0.3, reply: null, error: 'NotFoundError: model withdrawn' });
    const wrapper = await mountPage();
    const testButton = () => wrapper.findAll('[data-cy="TestModel"]')[0];

    await testButton().trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-cy="TestResult"]').text()).toBe('Answered in 1.2 s');

    await testButton().trigger('click');
    await flushPromises();
    expect(wrapper.find('[data-cy="TestError"]').text()).toContain('model withdrawn');
    expect(RemoteServices.testLlmModel).toHaveBeenCalledWith({ provider: 'nvidia_nim', model: 'nvidia/nemotron-3-ultra-550b-a55b' });
  });

  test('the keys of the site are listed and a key is given for any provider, which is then a provider with a key', async () => {
    const save = vi.spyOn(RemoteServices, 'saveSiteApiKey').mockResolvedValue(siteKeys(['gemini']));
    const fresh = settingsView();
    fresh.keys = { ...fresh.keys, gemini: true };
    vi.spyOn(RemoteServices, 'getLlmSettings').mockResolvedValue(fresh);
    const wrapper = await mountPage();
    expect(wrapper.find('[data-cy="NoKeys"]').exists()).toBe(true);

    const panel = wrapper.findComponent({ name: 'ApiKeysPanel' });
    (panel.vm as any).provider = 'gemini';
    (panel.vm as any).draft = '  AIza-site-key-1234  ';
    await flushPromises();
    await wrapper.find('[data-cy="SaveKey"]').trigger('click');
    await flushPromises();

    expect(save).toHaveBeenCalledWith('gemini', 'AIza-site-key-1234', '');
    expect(wrapper.findAll('[data-cy="ApiKeyRow"]')).toHaveLength(1);
    expect(vm(wrapper).view.keys.gemini).toBe(true);
    // what the administrator was changing in the rest of the page is left alone
    expect(vm(wrapper).dirty).toBe(false);
  });

  test('a key of the site that the provider refuses is reported', async () => {
    vi.spyOn(RemoteServices, 'saveSiteApiKey').mockRejectedValue('The provider did not accept this key: 401');
    const wrapper = await mountPage();

    const panel = wrapper.findComponent({ name: 'ApiKeysPanel' });
    (panel.vm as any).provider = 'groq';
    (panel.vm as any).draft = 'gsk-wrong-key-1234';
    await flushPromises();
    await wrapper.find('[data-cy="SaveKey"]').trigger('click');
    await flushPromises();

    expect(store.setError).toHaveBeenCalledWith('The provider did not accept this key: 401');
  });

  test('removing a key of the site asks first', async () => {
    vi.spyOn(RemoteServices, 'getSiteApiKeys').mockResolvedValue(siteKeys(['gemini']));
    const remove = vi.spyOn(RemoteServices, 'removeSiteApiKey').mockResolvedValue(siteKeys());
    const confirmation = vi.spyOn(window, 'confirm').mockReturnValue(false);
    const wrapper = await mountPage();

    await wrapper.find('[data-cy="RemoveKey"]').trigger('click');
    expect(remove).not.toHaveBeenCalled();

    confirmation.mockReturnValue(true);
    await wrapper.find('[data-cy="RemoveKey"]').trigger('click');
    await flushPromises();

    expect(remove).toHaveBeenCalledWith('gemini');
    expect(wrapper.findAll('[data-cy="ApiKeyRow"]')).toHaveLength(0);
  });

  test('a provider LiteLLM knows is called by the name the service gave it', async () => {
    const view = settingsView();
    view.providers = ['ollama', 'gemini', 'groq'];
    view.providerNames = { gemini: 'Google Gemini', groq: 'Groq' };
    view.keys = { ollama: true, gemini: true, groq: false };
    vi.spyOn(RemoteServices, 'getLlmSettings').mockResolvedValue(view);
    const wrapper = await mountPage();

    const row = wrapper.findComponent({ name: 'LlmModelRow' });
    expect((row.vm as any).providerItems.map((item: any) => item.title)).toEqual(['Ollama (local)', 'Google Gemini', 'Groq (no API key)']);
  });
});

