export type BeNibiruRewardType = 'CAPTURE' | 'SHARE';

export type SceneId = 'mainstage' | 'beach' | 'arch' | 'selfie-neon' | 'selfie-cyan' | 'selfie-sunset';

export type InstantPhoto = { kind: 'uri'; uri: string } | { kind: 'scene'; scene: SceneId };

export interface DualPhoto {
  back: InstantPhoto;
  front: InstantPhoto;
  takenAt: number;
}

export interface InstantAuthor {
  id: string;
  displayName: string;
  username: string;
  avatarUrl: string | null;
}

export interface FriendInstant extends DualPhoto {
  id: string;
  author: InstantAuthor;
}

export interface MyInstant extends DualPhoto {
  id: string;
  cycleId: string | null;
  audience: 'friends';
}

export interface BeNibiruCycle {
  id: string;
  triggerAt: number;
  completedAt: number | null;
  dismissed: boolean;
}
