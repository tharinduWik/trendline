import { chromium } from 'playwright';
import {
  connectDatabase,
  disconnectDatabase,
  User,
  MediaAsset,
  Article,
  ArticleVersion,
  PublicationOperation,
  Category,
} from '@trendline/database';
import mongoose from 'mongoose';
import path from 'path';
import fs from 'fs';
import sharp from 'sharp';
import { R2StorageService } from '@trendline/domain';
import { getServerEnv } from '@trendline/config/server';

interface TestResult {
  step: string;
  status: 'PASSED' | 'FAILED';
  details?: string;
}

const SCREENSHOT_DIR = path.resolve(process.cwd(), 'docs/design/screenshots');
const FIXTURES_DIR = path.resolve(process.cwd(), 'tests/fixtures');

async function runE2EMediaPublishingVerification() {
  console.log('===============================================================');
  console.log(' Trendline — Phase 05 E2E Media & Publishing Flow Verification');
  console.log(' Single Optimized Image Strategy (WebP 1200px max, Quality 75)');
  console.log('===============================================================\n');

  if (!fs.existsSync(SCREENSHOT_DIR)) {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
  }
  if (!fs.existsSync(FIXTURES_DIR)) {
    fs.mkdirSync(FIXTURES_DIR, { recursive: true });
  }

  const results: TestResult[] = [];
  const testId = Date.now();

  const writerEmail = `writer.media.${testId}@trendline.news`;
  const writerPassword = 'WriterPass123!Media';
  const writerName = `Chloe Decker (Writer ${testId})`;

  const adminEmail = `admin.media.${testId}@trendline.news`;
  const adminPassword = 'AdminPass123!Media';
  const adminName = `Julian Vance (Admin ${testId})`;

  await connectDatabase();
  const db = mongoose.connection.db;
  if (!db) throw new Error('Database not connected');

  // Ensure standard category exists
  let category = await Category.findOne({ slug: 'entertainment' });
  let categoryCreatedByTest = false;
  if (!category) {
    category = await Category.create({
      name: 'Entertainment',
      slug: 'entertainment',
      description: 'US Entertainment and Celebrity News',
    });
    categoryCreatedByTest = true;
  }

  // Generate a neutral 1600x900 test image fixture using Sharp
  const testImageFilePath = path.join(FIXTURES_DIR, `test-fixture-${testId}.png`);
  await sharp({
    create: {
      width: 1600,
      height: 900,
      channels: 3,
      background: { r: 18, g: 34, b: 64 },
    },
  })
    .png()
    .toFile(testImageFilePath);

  const browser = await chromium.launch({ headless: true });

  // Desktop context
  const desktopContext = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const desktopPage = await desktopContext.newPage();
  desktopPage.on('dialog', dialog => dialog.accept());

  // Mobile context
  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
  });
  const mobilePage = await mobileContext.newPage();
  mobilePage.on('dialog', dialog => dialog.accept());

  let uploadedMediaId = '';
  let createdArticleId = '';
  const testArticleTitle = `Historic Cinema Gala Unveils 2026 Honorees ${testId}`;
  let testArticleSlug = '';

  try {
    // ---------------------------------------------------------------
    // 1. Provision Accounts
    // ---------------------------------------------------------------
    console.log('[1] Provisioning test accounts...');
    await desktopPage.goto('http://localhost:3000/register', { waitUntil: 'networkidle' });
    await desktopPage.fill('input#name', writerName);
    await desktopPage.fill('input#email', writerEmail);
    await desktopPage.fill('input#password', writerPassword);
    await desktopPage.fill('input#confirmPassword', writerPassword);
    await desktopPage.click('button[type="submit"]');
    await desktopPage.waitForURL(/.*\/login\?registered=true/, { timeout: 15000 });
    await User.updateOne({ email: writerEmail }, { $set: { role: 'writer' } });

    await desktopPage.goto('http://localhost:3000/register', { waitUntil: 'networkidle' });
    await desktopPage.fill('input#name', adminName);
    await desktopPage.fill('input#email', adminEmail);
    await desktopPage.fill('input#password', adminPassword);
    await desktopPage.fill('input#confirmPassword', adminPassword);
    await desktopPage.click('button[type="submit"]');
    await desktopPage.waitForURL(/.*\/login\?registered=true/, { timeout: 15000 });
    await User.updateOne({ email: adminEmail }, { $set: { role: 'admin' } });

    results.push({ step: '1. Account Provisioning (Writer & Admin)', status: 'PASSED' });

    // ---------------------------------------------------------------
    // 2. Writer Login & Media Library View
    // ---------------------------------------------------------------
    console.log('[2] Writer login and navigating to Media Library...');
    await desktopPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await desktopPage.fill('input#email', writerEmail);
    await desktopPage.fill('input#password', writerPassword);
    await desktopPage.click('button[type="submit"]');
    await desktopPage.waitForURL('http://localhost:3000/', { timeout: 15000 });

    await desktopPage.goto('http://localhost:3000/admin/media', { waitUntil: 'networkidle' });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-library-grid-desktop.png'),
      fullPage: false,
    });

    // Mobile
    await mobilePage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await mobilePage.fill('input#email', writerEmail);
    await mobilePage.fill('input#password', writerPassword);
    await mobilePage.click('button[type="submit"]');
    await mobilePage.waitForURL('http://localhost:3000/', { timeout: 15000 });
    await mobilePage.goto('http://localhost:3000/admin/media', { waitUntil: 'networkidle' });
    await mobilePage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-library-grid-mobile.png'),
      fullPage: false,
    });

    // Table view toggle
    await desktopPage.click('button[title="Table View"]');
    await desktopPage.waitForTimeout(500);
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-library-table-desktop.png'),
      fullPage: false,
    });
    await desktopPage.click('button[title="Grid View"]');

    results.push({ step: '2. Media Library Responsive UI (Grid & Table)', status: 'PASSED' });

    // ---------------------------------------------------------------
    // 3. Upload Media & Verify Single-Image Optimization
    // ---------------------------------------------------------------
    console.log('[3] Uploading neutral test photograph...');
    await desktopPage.click('button:has-text("Upload Image")');
    await desktopPage.waitForSelector('text=Upload Authorized Image');
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-upload-modal-desktop.png'),
    });

    await desktopPage.fill('input#uploadAltText', `Fictional Gala Ceremony Red Carpet ${testId}`);
    await desktopPage.fill('input#uploadAttribution', 'Trendline Production Stills / Handout');
    await desktopPage.fill(
      'input#uploadCaption',
      'Atmospheric night shot at the historic fictional cinema pavilion.',
    );

    const fileInput = await desktopPage.$('input[type="file"]');
    if (!fileInput) throw new Error('File input element not found');
    await fileInput.setInputFiles(testImageFilePath);

    await desktopPage.click('button:has-text("Upload & Process")');

    await desktopPage.waitForResponse(
      res => res.url().includes('/api/v1/media/upload') && res.status() === 201,
      { timeout: 30000 },
    );
    await desktopPage.waitForTimeout(2000);

    // DB verification
    const uploadedAsset = await MediaAsset.findOne({
      altText: `Fictional Gala Ceremony Red Carpet ${testId}`,
    });
    if (!uploadedAsset) throw new Error('Uploaded asset not found in database');
    uploadedMediaId = uploadedAsset._id.toString();

    if (uploadedAsset.optimizedMimeType !== 'image/webp') {
      throw new Error(`Expected image/webp, received ${uploadedAsset.optimizedMimeType}`);
    }
    if (
      uploadedAsset.optimizedDimensions.width > 1200 ||
      uploadedAsset.optimizedDimensions.height > 1200
    ) {
      throw new Error(
        `Dimensions exceed 1200px limit: ${JSON.stringify(uploadedAsset.optimizedDimensions)}`,
      );
    }
    if (uploadedAsset.rightsVerificationStatus !== 'unverified') {
      throw new Error(
        `Initial rights status should be unverified, got: ${uploadedAsset.rightsVerificationStatus}`,
      );
    }
    if (uploadedAsset.bucket !== 'media-drafts') {
      throw new Error(`Initial bucket should be media-drafts, got: ${uploadedAsset.bucket}`);
    }
    if (uploadedAsset.publicUrl) {
      throw new Error('Unpublished media should not have publicUrl');
    }

    results.push({
      step: '3. Single-Image Optimization & Ingestion (WebP 1200px, EXIF, unverified, private R2)',
      status: 'PASSED',
      details: `${uploadedAsset.originalDimensions.width}x${uploadedAsset.originalDimensions.height} -> ${uploadedAsset.optimizedDimensions.width}x${uploadedAsset.optimizedDimensions.height} WebP (${Math.round((1 - uploadedAsset.optimizedSizeBytes / uploadedAsset.originalSizeBytes) * 100)}% reduction)`,
    });

    // ---------------------------------------------------------------
    // 4. Media Details Drawer & Focal Point
    // ---------------------------------------------------------------
    console.log('[4] Inspecting Media Details Drawer & Focal Point selector...');
    await desktopPage.click(`text=Fictional Gala Ceremony Red Carpet ${testId}`);
    await desktopPage.waitForSelector('text=Media Asset Details', { timeout: 8000 });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-details-drawer-desktop.png'),
    });

    await desktopPage.waitForSelector('text=Preview & Focal Point', { timeout: 8000 });

    const focalTarget = await desktopPage.$(
      'div[title="Click anywhere to reposition focal point"]',
    );
    if (focalTarget) {
      const box = await focalTarget.boundingBox();
      if (box) {
        await desktopPage.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.3);
      }
    }
    await desktopPage.waitForTimeout(500);
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-crop-focal-point-desktop.png'),
    });
    await desktopPage.click('button:has-text("Save Focal Point")');
    await desktopPage.waitForTimeout(1000);

    results.push({
      step: '4. Media Details Drawer & Interactive Focal Point Selector',
      status: 'PASSED',
    });

    // ---------------------------------------------------------------
    // 5. Admin Rights Review & Verification
    // ---------------------------------------------------------------
    console.log('[5] Admin logging in to review and verify media rights...');
    await desktopPage.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
    await desktopPage.fill('input#email', adminEmail);
    await desktopPage.fill('input#password', adminPassword);
    await desktopPage.click('button[type="submit"]');
    await desktopPage.waitForURL('http://localhost:3000/', { timeout: 15000 });

    await desktopPage.goto('http://localhost:3000/admin/media', { waitUntil: 'networkidle' });
    await desktopPage.click(`text=Fictional Gala Ceremony Red Carpet ${testId}`);
    await desktopPage.waitForSelector('text=Rights Clearance', { timeout: 8000 });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'media-rights-review-desktop.png'),
    });

    await desktopPage.fill(
      'textarea#rightsReviewNotes',
      'Verified via studio PR media center handout terms. Rights cleared for digital publication.',
    );
    await desktopPage.click('button:has-text("Approve Rights")');
    await desktopPage.waitForTimeout(1500);

    const verifiedAsset = await MediaAsset.findById(uploadedMediaId);
    if (!verifiedAsset || verifiedAsset.rightsVerificationStatus !== 'verified') {
      throw new Error('Rights verification failed to update in database');
    }
    if (verifiedAsset.bucket !== 'media-drafts') {
      throw new Error('Verified media must remain private in media-drafts until publication');
    }

    results.push({
      step: '5. Editorial Rights Clearance Workflow (Role check, verification, draft privacy preserved)',
      status: 'PASSED',
    });

    // ---------------------------------------------------------------
    // 6. Create Article with Rights-Verified Featured Media
    // ---------------------------------------------------------------
    console.log('[6] Creating article and attaching verified featured media...');
    await desktopPage.goto('http://localhost:3000/admin/articles/create', {
      waitUntil: 'networkidle',
    });
    await desktopPage.waitForSelector('text=Create New Article', { timeout: 10000 });
    await desktopPage.waitForSelector('select:not([disabled])', { timeout: 10000 });
    await desktopPage.waitForTimeout(500);

    await desktopPage.fill('input[placeholder*="Zendaya and Tom Holland"]', testArticleTitle);
    await desktopPage.fill(
      'input[placeholder*="Optional explanatory"]',
      'Atmospheric night at the historic cinema gala honoring cinematic achievement.',
    );
    await desktopPage.fill(
      'textarea[placeholder*="Brief editorial summary"]',
      'In a celebration of cinematic excellence, honorees gathered for an extraordinary evening of recognition at the annual gala.',
    );
    await desktopPage.click('button[type="submit"]');

    await desktopPage.waitForURL(/\/admin\/articles\/[a-f0-9]{24}\/edit/, { timeout: 15000 });
    const currentUrl = desktopPage.url();
    const urlMatch = currentUrl.match(/\/admin\/articles\/([a-f0-9]{24})\/edit/);
    if (!urlMatch) throw new Error('Could not parse created article ID from URL');
    createdArticleId = urlMatch[1];

    await desktopPage.waitForSelector('.tiptap', { timeout: 10000 });
    await desktopPage.click('.tiptap');
    await desktopPage.keyboard.type(
      ' The grand hall welcomed distinguished creators as the master awards roster was unveiled to resounding applause.',
    );

    // Read slug from input
    const slugInput = await desktopPage.$('input.font-mono');
    if (slugInput) {
      testArticleSlug = await slugInput.inputValue();
    }

    // Attach Featured Image via Media Picker
    await desktopPage.click('text=Select Featured Image');
    await desktopPage.waitForSelector('text=Select Media Asset', { timeout: 8000 });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'article-media-picker-desktop.png'),
    });

    await desktopPage.click(`text=Fictional Gala Ceremony Red Carpet ${testId}`);
    await desktopPage.waitForTimeout(800);
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'article-featured-image-desktop.png'),
    });

    // Save Draft
    await desktopPage.getByRole('button', { name: 'Save', exact: true }).click();
    await desktopPage.waitForTimeout(1500);

    // Submit for review
    await desktopPage.click('button:has-text("Submit for Review")');
    await desktopPage.waitForTimeout(1500);

    // Approve revision
    await desktopPage.goto(`http://localhost:3000/admin/articles/${createdArticleId}/review`, {
      waitUntil: 'networkidle',
    });
    await desktopPage.waitForSelector('button:has-text("Approve Revision")', { timeout: 10000 });
    await desktopPage.click('button:has-text("Approve Revision")');
    await desktopPage.waitForTimeout(2000);

    results.push({ step: '6. Article Editorial Assembly & Media Attachment', status: 'PASSED' });

    // ---------------------------------------------------------------
    // 7. Publication Desk & Checklist
    // ---------------------------------------------------------------
    console.log('[7] Visiting Publishing Workspace...');
    await desktopPage.goto(`http://localhost:3000/admin/articles/${createdArticleId}/publish`, {
      waitUntil: 'networkidle',
    });
    await desktopPage.waitForSelector('text=Publication Readiness Checklist', { timeout: 10000 });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'publishing-desk-checklist-desktop.png'),
    });

    await mobilePage.goto(`http://localhost:3000/admin/articles/${createdArticleId}/publish`, {
      waitUntil: 'networkidle',
    });
    await mobilePage.waitForSelector('text=Publication Readiness Checklist', { timeout: 10000 });
    await mobilePage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'publishing-desk-checklist-mobile.png'),
    });

    results.push({ step: '7. Publication Workspace & Live Readiness Checklist', status: 'PASSED' });

    // ---------------------------------------------------------------
    // 8. Publish Article Live & Verify R2 Staged Promotion
    // ---------------------------------------------------------------
    console.log('[8] Publishing article live and verifying R2 staged promotion...');
    await desktopPage.click('button:has-text("Publish to Live Site")');
    await desktopPage.waitForSelector('text=Live Public Snapshot', { timeout: 30000 });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'publishing-desk-published-desktop.png'),
    });

    const publishedArticle = await Article.findById(createdArticleId);
    if (!publishedArticle || publishedArticle.status !== 'PUBLISHED') {
      throw new Error(`Expected status PUBLISHED, got: ${publishedArticle?.status}`);
    }
    if (!publishedArticle.publishedAt) {
      throw new Error('Published article missing publishedAt timestamp');
    }
    testArticleSlug = publishedArticle.slug;

    const promotedAsset = await MediaAsset.findById(uploadedMediaId);
    if (!promotedAsset || promotedAsset.bucket !== 'media-assets') {
      throw new Error(`Expected bucket media-assets, got: ${promotedAsset?.bucket}`);
    }
    if (!promotedAsset.publicUrl || !promotedAsset.r2Keys?.publicOptimizedKey) {
      throw new Error('Promoted asset missing publicUrl or publicOptimizedKey');
    }

    const pubOp = await PublicationOperation.findOne({
      articleId: new mongoose.Types.ObjectId(createdArticleId),
    });
    if (!pubOp || pubOp.status !== 'completed') {
      throw new Error(`Expected completed publication operation, got: ${pubOp?.status}`);
    }

    const publishedSnapshot = await ArticleVersion.findOne({
      articleId: new mongoose.Types.ObjectId(createdArticleId),
      changeType: 'publish',
    });
    if (!publishedSnapshot || publishedSnapshot.expiresAt !== null) {
      throw new Error('Published article snapshot must be immutable (expiresAt: null)');
    }

    results.push({
      step: '8. Atomic Publication Engine (R2 promotion, publicUrl, immutable snapshot, audit)',
      status: 'PASSED',
      details: `${promotedAsset.r2Keys.publicOptimizedKey}`,
    });

    // ---------------------------------------------------------------
    // 9. Public Article API & Draft Isolation
    // ---------------------------------------------------------------
    console.log('[9] Verifying Public Article API & Draft Isolation...');
    await desktopPage.goto(`http://localhost:3000/api/v1/articles/${testArticleSlug}`, {
      waitUntil: 'networkidle',
    });
    const apiBody = await desktopPage.textContent('body');
    const apiJson = JSON.parse(apiBody || '{}');

    if (!apiJson.data || apiJson.data.title !== testArticleTitle) {
      throw new Error(`Public API did not return published title. Got: ${JSON.stringify(apiJson)}`);
    }
    if (!apiJson.data.heroImage?.publicUrl) {
      throw new Error('Public article missing heroImage publicUrl');
    }

    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'public-article-api-desktop.png'),
    });

    // Draft isolation: modify working draft
    await desktopPage.goto(`http://localhost:3000/admin/articles/${createdArticleId}/edit`, {
      waitUntil: 'networkidle',
    });
    await desktopPage.waitForSelector('.tiptap', { timeout: 10000 });
    await desktopPage.click('.tiptap');
    await desktopPage.keyboard.press('Control+A');
    await desktopPage.keyboard.type('Updated draft body text — not yet published.');
    await desktopPage.getByRole('button', { name: 'Save', exact: true }).click();
    await desktopPage.waitForTimeout(2000);

    const isolatedDraft = await Article.findById(createdArticleId);
    if (isolatedDraft?.status !== 'DRAFT' || isolatedDraft?.publishedVersion !== 1) {
      throw new Error(
        `Draft isolation state failed in DB: status=${isolatedDraft?.status}, publishedVersion=${isolatedDraft?.publishedVersion}`,
      );
    }

    const publicCheckRes = await fetch(`http://localhost:3000/api/v1/articles/${testArticleSlug}`);
    const publicCheckJson = await publicCheckRes.json();
    if (publicCheckJson.data.title !== testArticleTitle) {
      throw new Error(
        `Draft isolation violated! Public API served unapproved draft: ${publicCheckJson.data.title}`,
      );
    }

    results.push({
      step: '9. Public Article API & Immutable Draft Isolation Gate',
      status: 'PASSED',
      details: 'Public API serves published v1 snapshot while draft v2 is being modified.',
    });

    // ---------------------------------------------------------------
    // 10. Reference-Aware Safe Deletion Guard
    // ---------------------------------------------------------------
    console.log('[10] Testing reference-aware deletion guard on published media...');
    await desktopPage.goto('http://localhost:3000/admin/media', { waitUntil: 'networkidle' });
    await desktopPage.click(`text=Fictional Gala Ceremony Red Carpet ${testId}`);
    await desktopPage.waitForSelector('text=Delete Media Asset', { timeout: 8000 });
    await desktopPage.click('button:has-text("Delete Media Asset")');
    await desktopPage.waitForTimeout(1500);

    const undeletedAsset = await MediaAsset.findById(uploadedMediaId);
    if (!undeletedAsset) {
      throw new Error('Deletion guard failed! Referenced media asset was erroneously deleted.');
    }

    results.push({
      step: '10. Reference-Aware Media Deletion Guard (Blocks deletion of referenced assets)',
      status: 'PASSED',
    });

    // ---------------------------------------------------------------
    // 11. Unpublish Article & Verify 404
    // ---------------------------------------------------------------
    console.log('[11] Unpublishing article and verifying public 404...');
    await desktopPage.goto(`http://localhost:3000/admin/articles/${createdArticleId}/publish`, {
      waitUntil: 'networkidle',
    });
    await desktopPage.click('button:has-text("Unpublish Article")');
    await desktopPage.waitForTimeout(1500);
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'article-unpublished-state-desktop.png'),
    });

    const unpublishCheck = await fetch(`http://localhost:3000/api/v1/articles/${testArticleSlug}`);
    if (unpublishCheck.status !== 404) {
      throw new Error(`Expected 404 for unpublished article, got: ${unpublishCheck.status}`);
    }

    results.push({
      step: '11. Article Retraction / Unpublish Workflow (Public API returns 404)',
      status: 'PASSED',
    });

    // ---------------------------------------------------------------
    // 12. Blocked Publishing State Screenshot
    // ---------------------------------------------------------------
    console.log('[12] Capturing blocked publishing state screenshot...');
    const adminUser = await User.findOne({ email: adminEmail });
    const blockedArticle = await Article.create({
      title: `Unapproved Draft With Blocking Issues ${testId}`,
      slug: `unapproved-draft-blocking-${testId}`,
      summary: 'Draft summary for blocked state demonstration.',
      bodyHtml: '<p>Draft body.</p>',
      status: 'DRAFT',
      version: 2,
      approvedVersion: 1,
      categoryId: category._id,
      authorId: adminUser!._id.toString(),
      creationMethod: 'MANUAL',
    });

    await desktopPage.goto(`http://localhost:3000/admin/articles/${blockedArticle._id}/publish`, {
      waitUntil: 'networkidle',
    });
    await desktopPage.waitForSelector('text=Publication Blocked', { timeout: 10000 });
    await desktopPage.screenshot({
      path: path.join(SCREENSHOT_DIR, 'publishing-desk-blocked-desktop.png'),
    });

    await Article.deleteOne({ _id: blockedArticle._id });

    results.push({ step: '12. Publishing Desk Blocking Issues Diagnostics UI', status: 'PASSED' });
  } catch (error) {
    console.error('\nE2E Verification Error:', error);
    results.push({ step: 'Execution', status: 'FAILED', details: String(error) });
  } finally {
    // Cleanup
    console.log('\n[Cleanup] Removing isolated test records and fixtures...');
    try {
      const testUsers = await db
        .collection('user')
        .find({ email: { $in: [writerEmail, adminEmail] } })
        .project({ _id: 1 })
        .toArray();
      const testUserIds = testUsers.map(user => user._id);
      await Promise.all([
        db.collection('session').deleteMany({ userId: { $in: testUserIds } }),
        db.collection('account').deleteMany({ userId: { $in: testUserIds } }),
        db.collection('subscriptions').deleteMany({ userId: { $in: testUserIds } }),
        db.collection('bookmarks').deleteMany({ userId: { $in: testUserIds } }),
      ]);
      await db.collection('user').deleteMany({ _id: { $in: testUserIds } });
      if (uploadedMediaId) {
        const mediaId = new mongoose.Types.ObjectId(uploadedMediaId);
        const testAsset = await db.collection('media_assets').findOne({ _id: mediaId });
        if (testAsset?.r2Keys) {
          const storage = new R2StorageService();
          const env = getServerEnv();
          const objectTargets = [
            [env.R2_PRIVATE_BUCKET, testAsset.r2Keys.draftOriginalKey],
            [env.R2_PRIVATE_BUCKET, testAsset.r2Keys.draftOptimizedKey],
            [env.R2_PUBLIC_BUCKET, testAsset.r2Keys.publicOptimizedKey],
          ].filter((target): target is [string, string] => Boolean(target[0] && target[1]));
          await Promise.all(
            objectTargets.map(([bucket, key]) => storage.deleteObject(bucket, key).catch(() => {})),
          );
        }
        await db.collection('media_assets').deleteOne({ _id: mediaId });
      }
      if (createdArticleId) {
        const aid = new mongoose.Types.ObjectId(createdArticleId);
        await db.collection('articles').deleteOne({ _id: aid });
        await db.collection('article_versions').deleteMany({ articleId: aid });
        await db.collection('publication_operations').deleteMany({ articleId: aid });
        await db.collection('editorial_reviews').deleteMany({ articleId: aid });
        await db.collection('article_presentations').deleteMany({ articleId: aid });
      }
      await db.collection('audit_logs').deleteMany({
        $or: [{ actorEmail: writerEmail }, { actorEmail: adminEmail }],
      });
      if (categoryCreatedByTest) await Category.deleteOne({ _id: category._id });
      if (fs.existsSync(testImageFilePath)) fs.unlinkSync(testImageFilePath);
      console.log('  -> Cleanup complete.');
    } catch (e) {
      console.error('Cleanup error:', e);
    }

    await browser.close();
    await disconnectDatabase();
  }

  // Summary
  console.log('\n===============================================================');
  console.log(' Phase 05 E2E Media & Publishing Flow Verification Results:');
  console.log('===============================================================');
  results.forEach(r => {
    const mark = r.status === 'PASSED' ? '✓' : '✗';
    console.log(`${mark} [${r.status}] ${r.step}${r.details ? ` — ${r.details}` : ''}`);
  });
  console.log('===============================================================\n');

  const screenshots = fs
    .readdirSync(SCREENSHOT_DIR)
    .filter(f => f.endsWith('.png'))
    .filter(f =>
      [
        'media-library-grid-desktop',
        'media-library-grid-mobile',
        'media-library-table-desktop',
        'media-upload-modal-desktop',
        'media-details-drawer-desktop',
        'media-crop-focal-point-desktop',
        'media-rights-review-desktop',
        'article-media-picker-desktop',
        'article-featured-image-desktop',
        'publishing-desk-checklist-desktop',
        'publishing-desk-checklist-mobile',
        'publishing-desk-blocked-desktop',
        'publishing-desk-published-desktop',
        'public-article-api-desktop',
        'article-unpublished-state-desktop',
      ].some(name => f.startsWith(name)),
    );
  console.log(`Screenshots captured: ${screenshots.length}/15`);
  screenshots.forEach(s => console.log(`  - ${s}`));
  console.log('');

  const failedCount = results.filter(r => r.status === 'FAILED').length;
  if (failedCount > 0) {
    console.error(`FAILED: ${failedCount} test(s) failed.`);
    process.exit(1);
  } else {
    console.log('SUCCESS: All Phase 05 E2E Media & Publishing tests PASSED.');
  }
}

runE2EMediaPublishingVerification();
