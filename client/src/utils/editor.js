import { publishProblems } from './publish.js';
export const emptyForm = {
  title: '',
  subtitle: '',
  content: '',
  coverImage: '',
  category: '',
  tags: [],
  seoTitle: '',
  seoDescription: '',
};

export const formFromBlog = (blog) => ({
  title: blog.title || '',
  subtitle: blog.subtitle || '',
  content: blog.content || '',
  coverImage: blog.coverImage || '',
  category: blog.category?._id || '',
  tags: (blog.tags || []).map((t) => t.name),
  seoTitle: blog.seo?.title || '',
  seoDescription: blog.seo?.description || '',
});

export const toPayload = (form) => ({ ...form, category: form.category || null });

export const textLength = (html = '') =>
  new DOMParser()
    .parseFromString(
      html.replace(/<\/(p|h[1-6]|li|blockquote|pre|tr|td|th)>|<br\s*\/?>/gi, ' $&'),
      'text/html',
    )
    .body.textContent.replace(/\s+/g, ' ')
    .trim().length;

export const hasContent = (form) =>
  form.title.trim() !== '' || textLength(form.content) > 0 || /<(img|hr|table)/.test(form.content);

export const getProblems = (form) => publishProblems(form, textLength(form.content));
