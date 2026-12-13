import type { DualPhoto, FriendInstant, InstantAuthor, SceneId } from './benibiru.types';

const MINUTE = 60_000;
const BACK_SCENES: SceneId[] = ['mainstage', 'beach', 'arch'];
const FRONT_SCENES: SceneId[] = ['selfie-neon', 'selfie-cyan', 'selfie-sunset'];

const DEMO_FRIENDS: { author: InstantAuthor; back: SceneId; front: SceneId; minutesAgo: number }[] = [
  {
    author: { id: 'demo-maya', displayName: 'Maya Chen', username: 'maya_chen', avatarUrl: null },
    back: 'mainstage',
    front: 'selfie-neon',
    minutesAgo: 4,
  },
  {
    author: { id: 'demo-alex', displayName: 'Alex Rivera', username: 'alex.rivera', avatarUrl: null },
    back: 'beach',
    front: 'selfie-sunset',
    minutesAgo: 11,
  },
  {
    author: { id: 'demo-jordan', displayName: 'Jordan Lee', username: 'jordan.lee', avatarUrl: null },
    back: 'arch',
    front: 'selfie-cyan',
    minutesAgo: 23,
  },
];

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export function demoFriendInstants(now: number): FriendInstant[] {
  return DEMO_FRIENDS.map(({ author, back, front, minutesAgo }) => ({
    id: `${author.id}-${now.toString(36)}`,
    author,
    back: { kind: 'scene', scene: back },
    front: { kind: 'scene', scene: front },
    takenAt: now - minutesAgo * MINUTE,
  }));
}

export function demoDualPhoto(now: number): DualPhoto {
  return {
    back: { kind: 'scene', scene: pick(BACK_SCENES) },
    front: { kind: 'scene', scene: pick(FRONT_SCENES) },
    takenAt: now,
  };
}
