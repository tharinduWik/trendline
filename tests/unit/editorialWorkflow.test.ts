import { describe, it, expect } from 'vitest';
import {
  slugify,
  ConcurrencyConflictError,
  WorkflowTransitionError,
  EditorialAuthorizationError,
} from '@trendline/domain';
import { ARTICLE_STATUS, USER_ROLE } from '@trendline/shared';

describe('Editorial Workflow & Concurrency Rules', () => {
  describe('slugify helper', () => {
    it('converts titles into clean, lowercase, hyphenated URL slugs', () => {
      expect(slugify('Zendaya & Tom Holland Announce Historic 2026 Film!')).toBe(
        'zendaya-tom-holland-announce-historic-2026-film',
      );
      expect(slugify('  Messy   Spacing and --- Dashes ---  ')).toBe('messy-spacing-and-dashes');
      expect(slugify("Taylor Swift's Era Tour Film")).toBe('taylor-swifts-era-tour-film');
    });

    it('handles empty or special character strings gracefully', () => {
      expect(slugify('$$$%%%')).toBe('');
      expect(slugify('Hello World')).toBe('hello-world');
    });
  });

  describe('ConcurrencyConflictError', () => {
    it('contains currentVersion and expectedVersion properties', () => {
      const err = new ConcurrencyConflictError(
        'Version conflict detected',
        2, // expectedVersion
        3, // currentVersion
      );

      expect(err.name).toBe('ConcurrencyConflictError');
      expect(err.expectedVersion).toBe(2);
      expect(err.currentVersion).toBe(3);
      expect(err.message).toBe('Version conflict detected');
    });
  });

  describe('Workflow & Editorial Errors', () => {
    it('instantiates WorkflowTransitionError and EditorialAuthorizationError correctly', () => {
      const transErr = new WorkflowTransitionError('Cannot submit approved article');
      expect(transErr.name).toBe('WorkflowTransitionError');
      expect(transErr.message).toBe('Cannot submit approved article');

      const authErr = new EditorialAuthorizationError('Author cannot review their own article');
      expect(authErr.name).toBe('EditorialAuthorizationError');
      expect(authErr.message).toBe('Author cannot review their own article');
    });
  });

  describe('Editorial Separation of Duties Invariant', () => {
    function canReviewArticle(authorId: string, reviewerId: string, reviewerRole: string): boolean {
      if (reviewerRole === USER_ROLE.SUPER_ADMIN) return true;
      if (authorId === reviewerId) return false;
      return [USER_ROLE.EDITOR, USER_ROLE.ADMIN].includes(reviewerRole as any);
    }

    it('prohibits an editor or writer from reviewing their own article', () => {
      const authorId = 'user_123';
      const reviewerId = 'user_123'; // Same user!

      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.EDITOR)).toBe(false);
      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.ADMIN)).toBe(false);
      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.WRITER)).toBe(false);
    });

    it('allows distinct editor or admin to review', () => {
      const authorId = 'user_123';
      const reviewerId = 'user_456'; // Distinct user

      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.EDITOR)).toBe(true);
      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.ADMIN)).toBe(true);
      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.WRITER)).toBe(false);
    });

    it('allows super_admin override for administrative emergency bypass', () => {
      const authorId = 'user_123';
      const reviewerId = 'user_123';

      expect(canReviewArticle(authorId, reviewerId, USER_ROLE.SUPER_ADMIN)).toBe(true);
    });
  });

  describe('Workflow State Machine Transitions', () => {
    const validTransitions: Record<string, string[]> = {
      [ARTICLE_STATUS.DRAFT]: [ARTICLE_STATUS.PENDING_REVIEW],
      [ARTICLE_STATUS.CHANGES_REQUIRED]: [ARTICLE_STATUS.PENDING_REVIEW],
      [ARTICLE_STATUS.PENDING_REVIEW]: [
        ARTICLE_STATUS.CHANGES_REQUIRED,
        ARTICLE_STATUS.APPROVED,
        ARTICLE_STATUS.REJECTED,
      ],
      [ARTICLE_STATUS.APPROVED]: [ARTICLE_STATUS.DRAFT], // editing an approved article returns it to draft
    };

    function isValidTransition(from: string, to: string): boolean {
      return (validTransitions[from] || []).includes(to);
    }

    it('validates permitted editorial state transitions', () => {
      expect(isValidTransition(ARTICLE_STATUS.DRAFT, ARTICLE_STATUS.PENDING_REVIEW)).toBe(true);
      expect(isValidTransition(ARTICLE_STATUS.PENDING_REVIEW, ARTICLE_STATUS.APPROVED)).toBe(true);
      expect(
        isValidTransition(ARTICLE_STATUS.PENDING_REVIEW, ARTICLE_STATUS.CHANGES_REQUIRED),
      ).toBe(true);
      expect(
        isValidTransition(ARTICLE_STATUS.CHANGES_REQUIRED, ARTICLE_STATUS.PENDING_REVIEW),
      ).toBe(true);
      expect(isValidTransition(ARTICLE_STATUS.APPROVED, ARTICLE_STATUS.DRAFT)).toBe(true);
    });

    it('rejects invalid workflow jumps', () => {
      // Cannot jump straight from DRAFT to APPROVED without review
      expect(isValidTransition(ARTICLE_STATUS.DRAFT, ARTICLE_STATUS.APPROVED)).toBe(false);
      // Cannot jump straight from CHANGES_REQUIRED to APPROVED without re-submitting
      expect(isValidTransition(ARTICLE_STATUS.CHANGES_REQUIRED, ARTICLE_STATUS.APPROVED)).toBe(
        false,
      );
    });
  });
});
