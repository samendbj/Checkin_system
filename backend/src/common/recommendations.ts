const RECOMMENDATIONS_MAP: Record<string, string[]> = {
  'Introduction to Python Programming': [
    'Web Design Bootcamp',
    'Data Science Introduction',
    'AI Exploration Seminar',
  ],
  'English Conversation Club': [
    'Youth Leadership & Public Speaking',
    'Advanced English Debate Circle',
    'Creative Writing Club',
  ],
  'Youth Leadership & Public Speaking': [
    'English Conversation Club',
    'Civic Action Workshops',
    'Model United Nations Club',
  ],
  'Web Design Bootcamp': [
    'Introduction to Python Programming',
    'UI/UX Figma Club',
    'Javascript Masterclass',
  ],
};

export function getRecommendations(attendedActivityTitles: string[]): string[] {
  const suggested = new Set<string>();

  attendedActivityTitles.forEach((title) => {
    const recs = RECOMMENDATIONS_MAP[title];
    if (recs) recs.forEach((r) => suggested.add(r));
  });

  if (suggested.size === 0) {
    suggested.add('English Conversation Club');
    suggested.add('Introduction to Python Programming');
  }

  return Array.from(suggested).slice(0, 3);
}
