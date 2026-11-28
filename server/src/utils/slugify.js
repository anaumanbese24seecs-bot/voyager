export const slugify = (value = '') =>
  String(value)
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90);

export const uniqueSlug = async (Model, base, excludeId = null) => {
  const root = slugify(base) || 'item';
  let candidate = root;
  let counter = 2;
  while (
    await Model.exists({
      slug: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    candidate = `${root}-${counter}`;
    counter += 1;
  }
  return candidate;
};
