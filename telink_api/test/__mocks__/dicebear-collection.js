// Jest mock for @dicebear/collection.
// Exposes the style identifiers the controller references. The mock Avatar
// class in dicebear-core.js ignores the style contents; it only records the
// reference to prove the controller wired the correct style.
module.exports = {
  notionists: { name: 'notionists' },
  notionistsNeutral: { name: 'notionists-neutral' },
};