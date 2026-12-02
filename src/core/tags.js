// Tag names are unique, ignoring capitals and surrounding spaces. exceptId: the tag being renamed.
export const tagNameTaken = (tags, name, exceptId) => {
  const key = name.trim().toLowerCase();
  return tags.some(t => t.id !== exceptId && t.name.trim().toLowerCase() === key);
};
