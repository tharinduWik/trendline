import mongoose from 'mongoose';
import {
  Article,
  ArticleVersion,
  AiGenerationJob,
  AuditLog,
  connectDatabase,
  disconnectDatabase,
} from '@trendline/database';
import { htmlToTiptapDocument, sanitizeAndRenderTiptap } from '@trendline/domain';
import { CREATION_METHOD } from '@trendline/shared';

const articleId = process.argv[2];

async function repairGeneratedArticleBody() {
  if (!articleId || !mongoose.Types.ObjectId.isValid(articleId)) {
    throw new Error('Usage: tsx scripts/repairGeneratedArticleBody.ts <draft-article-object-id>');
  }

  await connectDatabase({ role: 'api' });
  try {
    const article = await Article.findById(articleId);
    if (!article) throw new Error('Article not found.');
    if (article.creationMethod !== CREATION_METHOD.AI_ASSISTED) {
      throw new Error('Only AI-assisted drafts are eligible for this body-format repair.');
    }
    if (article.status === 'PUBLISHED' || article.publishedVersion) {
      throw new Error(
        'Published articles require the normal correction workflow and cannot be repaired in place.',
      );
    }
    const sourceHtml =
      article.bodyHtml?.trim() ||
      (
        await AiGenerationJob.findOne({ articleId: article._id })
          .sort({ completedAt: -1, createdAt: -1 })
          .select('generatedContent')
          .lean()
      )?.generatedContent?.bodyHtml;
    if (!sourceHtml?.trim()) {
      throw new Error(
        'Neither the draft nor its generation job contains a recoverable article body.',
      );
    }

    const bodyJson = htmlToTiptapDocument(sourceHtml);
    const rendered = sanitizeAndRenderTiptap(bodyJson);
    if (!rendered.plainText)
      throw new Error('The generated body could not be converted to editable prose.');

    article.bodyJson = bodyJson;
    article.bodyHtml = rendered.html;
    article.bodyText = rendered.plainText;
    article.readTimeMinutes = rendered.readTimeMinutes;
    await article.save();

    await ArticleVersion.updateOne(
      { articleId: article._id, versionNumber: article.version, expiresAt: { $type: 'date' } },
      {
        $set: {
          bodyJson,
          bodyHtml: rendered.html,
          bodyText: rendered.plainText,
          changeNote: 'Repaired AI-generated HTML body into structured Tiptap content.',
        },
      },
    );

    await AuditLog.create({
      actorId: article.authorId,
      action: 'article.ai_body_json_repaired',
      targetType: 'article',
      targetId: article._id.toString(),
      outcome: 'success',
      details: { version: article.version, wordCount: rendered.wordCount },
    });

    console.log(
      `Repaired ${article._id.toString()}: ${rendered.wordCount} words, ${rendered.readTimeMinutes} min read.`,
    );
  } finally {
    await disconnectDatabase();
  }
}

repairGeneratedArticleBody().catch(error => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
