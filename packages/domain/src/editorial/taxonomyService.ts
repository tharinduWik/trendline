import mongoose from 'mongoose';
import { Category, Tag, Celebrity, Article, User } from '@trendline/database';
import { USER_ROLE } from '@trendline/shared';
import { slugify } from './articleService.js';

export class TaxonomyService {
  /* ================= CATEGORIES ================= */

  async listCategories(includeInactive = false): Promise<any[]> {
    const filter = includeInactive ? {} : { isActive: true };
    const categories = await Category.find(filter).sort({ displayOrder: 1, name: 1 }).lean();

    // Attach article counts
    const counts = await Article.aggregate([
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map(c => [c._id.toString(), c.count]));

    return categories.map(cat => ({
      ...cat,
      articleCount: countMap.get(cat._id.toString()) || 0,
    }));
  }

  async createCategory(data: {
    name: string;
    slug?: string;
    description?: string;
    displayOrder?: number;
  }) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const existing = await Category.findOne({ slug });
    if (existing) {
      throw new Error(`Category slug '${slug}' is already in use`);
    }

    return await Category.create({
      name: data.name.trim(),
      slug,
      description: data.description?.trim(),
      displayOrder: data.displayOrder ?? 0,
      isActive: true,
    });
  }

  async updateCategory(
    id: string,
    data: {
      name?: string;
      slug?: string;
      description?: string;
      displayOrder?: number;
      isActive?: boolean;
    },
  ) {
    const category = await Category.findById(id);
    if (!category) throw new Error('Category not found');

    if (data.slug && data.slug !== category.slug) {
      const slug = slugify(data.slug);
      const existing = await Category.findOne({ slug, _id: { $ne: category._id } });
      if (existing) throw new Error(`Category slug '${slug}' is already in use`);
      category.slug = slug;
    }

    if (data.name !== undefined) category.name = data.name.trim();
    if (data.description !== undefined) category.description = data.description?.trim();
    if (data.displayOrder !== undefined) category.displayOrder = data.displayOrder;
    if (data.isActive !== undefined) category.isActive = data.isActive;

    await category.save();
    return category;
  }

  async deleteCategory(id: string) {
    const category = await Category.findById(id);
    if (!category) throw new Error('Category not found');

    // Safety check: verify no article is using this category
    const articleCount = await Article.countDocuments({
      categoryId: new mongoose.Types.ObjectId(id),
    });

    if (articleCount > 0) {
      throw new Error(
        `Cannot delete category '${category.name}' because it is assigned to ${articleCount} article(s). Deactivate it instead.`,
      );
    }

    await Category.deleteOne({ _id: category._id });
    return { success: true };
  }

  /* ================= TAGS ================= */

  async listTags(search?: string, page = 1, limit = 50) {
    const query: Record<string, any> = {};
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: searchRegex }, { slug: searchRegex }];
    }

    const skip = (page - 1) * limit;
    const [tags, total] = await Promise.all([
      Tag.find(query).sort({ articleCount: -1, name: 1 }).skip(skip).limit(limit).lean(),
      Tag.countDocuments(query),
    ]);

    return {
      tags,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async createTag(name: string) {
    const normalizedName = name.trim().toLowerCase();
    const slug = slugify(normalizedName);

    const existing = await Tag.findOne({ slug });
    if (existing) return existing;

    return await Tag.create({
      name: normalizedName,
      slug,
      articleCount: 0,
    });
  }

  async updateTag(id: string, name: string) {
    const tag = await Tag.findById(id);
    if (!tag) throw new Error('Tag not found');

    const normalizedName = name.trim().toLowerCase();
    const slug = slugify(normalizedName);

    const existing = await Tag.findOne({ slug, _id: { $ne: tag._id } });
    if (existing) throw new Error(`Tag with name/slug '${slug}' already exists`);

    tag.name = normalizedName;
    tag.slug = slug;
    await tag.save();
    return tag;
  }

  async deleteTag(id: string) {
    const tag = await Tag.findById(id);
    if (!tag) throw new Error('Tag not found');

    // Check if referenced
    const referenced = await Article.countDocuments({ tags: tag.slug });
    if (referenced > 0) {
      throw new Error(
        `Cannot delete tag '${tag.name}' because it is in use by ${referenced} article(s)`,
      );
    }

    await Tag.deleteOne({ _id: tag._id });
    return { success: true };
  }

  /* ================= CELEBRITIES ================= */

  async listCelebrities(search?: string, page = 1, limit = 50) {
    const query: Record<string, any> = {};
    if (search) {
      const searchRegex = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [{ name: searchRegex }, { aliases: searchRegex }, { slug: searchRegex }];
    }

    const skip = (page - 1) * limit;
    const [celebrities, total] = await Promise.all([
      Celebrity.find(query).sort({ name: 1 }).skip(skip).limit(limit).lean(),
      Celebrity.countDocuments(query),
    ]);

    return {
      celebrities,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async createCelebrity(data: {
    name: string;
    slug?: string;
    aliases?: string[];
    bio?: string;
    primaryNiche?: string;
  }) {
    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const existing = await Celebrity.findOne({ slug });
    if (existing) throw new Error(`Celebrity slug '${slug}' is already in use`);

    return await Celebrity.create({
      name: data.name.trim(),
      slug,
      aliases: (data.aliases || []).map(a => a.trim()).filter(Boolean),
      bio: data.bio?.trim(),
      primaryNiche: data.primaryNiche?.trim() || 'General Entertainment',
      isActive: true,
    });
  }

  async updateCelebrity(
    id: string,
    data: {
      name?: string;
      slug?: string;
      aliases?: string[];
      bio?: string;
      primaryNiche?: string;
      isActive?: boolean;
    },
  ) {
    const celebrity = await Celebrity.findById(id);
    if (!celebrity) throw new Error('Celebrity not found');

    if (data.slug && data.slug !== celebrity.slug) {
      const slug = slugify(data.slug);
      const existing = await Celebrity.findOne({ slug, _id: { $ne: celebrity._id } });
      if (existing) throw new Error(`Celebrity slug '${slug}' is already in use`);
      celebrity.slug = slug;
    }

    if (data.name !== undefined) celebrity.name = data.name.trim();
    if (data.aliases !== undefined) {
      celebrity.aliases = data.aliases.map(a => a.trim()).filter(Boolean);
    }
    if (data.bio !== undefined) celebrity.bio = data.bio?.trim();
    if (data.primaryNiche !== undefined) celebrity.primaryNiche = data.primaryNiche?.trim();
    if (data.isActive !== undefined) celebrity.isActive = data.isActive;

    await celebrity.save();
    return celebrity;
  }

  async getCelebrityById(id: string): Promise<any> {
    const celebrity = await Celebrity.findById(id).lean();
    if (!celebrity) throw new Error('Celebrity not found');
    return celebrity;
  }

  /* ================= AUTHORS ================= */

  async listAuthors(): Promise<any[]> {
    const authors = await User.find({
      role: { $in: [USER_ROLE.WRITER, USER_ROLE.EDITOR, USER_ROLE.ADMIN, USER_ROLE.SUPER_ADMIN] },
      status: 'active',
    })
      .select('_id name role image bio createdAt')
      .lean();

    // Attach article counts
    const authorIds = authors.map(a => a._id.toString());
    const counts = await Article.aggregate([
      { $match: { authorId: { $in: authorIds } } },
      { $group: { _id: '$authorId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map(c => [c._id.toString(), c.count]));

    return authors.map(author => ({
      ...author,
      articleCount: countMap.get(author._id.toString()) || 0,
    }));
  }
}

export const taxonomyService = new TaxonomyService();
