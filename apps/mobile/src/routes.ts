export type Route =
  | { name: 'home' }
  | { name: 'learn' }
  | { name: 'quiz'; id: string }
  | { name: 'trophies' }
  | { name: 'wardrobe' }
  | { name: 'courses' }
  | { name: 'play' }
  | { name: 'habits'; start?: 'breathe' }
  | { name: 'stories' }
  | { name: 'parent' }
  | { name: 'groups' }
  | { name: 'credits' };
