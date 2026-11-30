import { describe, expect, it } from 'vitest';
import {
  ArticleGenerationService,
  GenerationTopicNotFoundError,
  type GenerationActor,
} from '@trendline/domain';

const actor: GenerationActor = {
  id: 'test-editor',
  email: 'test-editor@example.test',
  name: 'Test Editor',
  role: 'editor',
};

describe('ArticleGenerationService topic validation', () => {
  it('rejects a non-database topic identifier before opening a batch', async () => {
    const service = new ArticleGenerationService();
    await expect(service.createBatch(['topic_placeholder'], actor)).rejects.toBeInstanceOf(
      GenerationTopicNotFoundError,
    );
  });
});
