# MANUAL_GENERATION_GUIDE.md — Editorial Team Guide for AI News Studio

## 1. Navigating to the AI News Studio

Log in as an administrator or editor and click **AI News Studio** in the left sidebar navigation (`/admin/ai-studio`).

## 2. Generating & Discovering Topics

1. **Discover Current Stories:** Click **Generate Topics**.
   - The system queries Google Trends US and verified trade feeds (Variety, Deadline, Billboard, THR, People, EW).
   - In offline test mode or local simulation, click **Simulate Demo Feed** to load instantaneous curated opportunities.
2. **Review Candidates:**
   - Inspect the **Editorial Opportunity Score** (0–100). Higher scores indicate breaking velocity and trade corroboration.
   - Note any amber **Duplicate Warnings** if an existing Trendline article already covers the angle.
3. **Add Breaking Custom Topic:**
   - Click **Add Topic** to manually enter an exclusive press tip or unindexed news lead.

## 3. Selecting Topics & Generating Drafts

1. Check the box for up to 10 stories (or click **Select All**).
2. Click **Proceed with X Articles**.
3. Watch the progress tracker execute the 4 bounded steps:
   - *Researching* $\to$ *Writing* $\to$ *Reviewing Quality* $\to$ *Saving Draft*.
4. Once completed, the screen advances to **Stage 3: Review Drafts**.

## 4. Attaching Images & Fact-Checking in the CMS

> [!IMPORTANT]
> Trendline prohibits automated image scraping or generating artificial celebrity portraits with AI. You must manually find and attach an authorized photograph.

1. On the generated article card, click **Edit Draft**. This opens the standard CMS editor.
2. In the right sidebar, locate the **Image Search Suggestions** box:
   - Click any suggestion (e.g. `"Sydney Sweeney red carpet premiere"`) to copy it to your clipboard.
3. Use the copied query in your authorized press wire, Getty Images, or studio press portal account to locate a legally licensed photo.
4. Go to **Media Library** (`/admin/media`), upload the WebP photo, specify Alt Text and photographer attribution, and verify rights.
5. In the article editor, attach the verified photograph as the **Hero Cover Image**.
6. Review the draft text, make human editorial refinements, and click **Submit for Review**.
7. In the Review Desk, an editor approves the revision (`approvedVersion === version`).
8. Go to the **Publish Desk** (`/admin/articles/[id]/publish`) and click **Publish to Live Site**.
