// Shared by the API and editor. The API supplies length after sanitizing HTML.
export function publishProblems({ title, category, coverImage }, length) {
  const problems = [];
  if ((title || '').trim().length < 5) problems.push('Add a title (at least 5 characters)');
  if (length < 50) problems.push('Write at least a few sentences of content');
  if (!category) problems.push('Choose a category');
  if (!(coverImage || '').trim()) problems.push('Add a cover image');
  return problems;
}
