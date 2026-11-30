import { IAiProvider } from './types.js';
import { MockAiProvider } from './mockProvider.js';
import { GeminiAiProvider } from './geminiProvider.js';

let activeProvider: IAiProvider | null = null;

export function getAiProvider(forcedType?: 'gemini' | 'mock' | 'anthropic'): IAiProvider {
  if (forcedType === 'mock') {
    return new MockAiProvider();
  }

  if (forcedType === 'gemini') {
    return new GeminiAiProvider();
  }

  if (activeProvider && !forcedType) {
    return activeProvider;
  }

  const configuredProvider = process.env.AI_PROVIDER || 'mock';

  if (configuredProvider === 'gemini') {
    activeProvider = new GeminiAiProvider();
  } else {
    activeProvider = new MockAiProvider();
  }

  return activeProvider;
}

export function resetAiProvider(): void {
  activeProvider = null;
}
