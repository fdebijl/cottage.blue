/** How a frame differs from a moth standing still. Distances are in native pixels, "left" is the moth's own left. */
export interface MothPose {
  /** How far the body is lifted off its feet */
  rise: number;
  /** How far the body rocks to the left. The head rocks twice as far. */
  waddle: number;
  /** How far the head and ruff move forward */
  lean: number;
  /** How far the left foot is ahead of the right one */
  stride: number;
  leftFootLift: number;
  rightFootLift: number;
  /** How far the tips of the antennae hang down */
  droop: number;
  /** Radians the tails swing to the left */
  tailSwing: number;
  /** How far a paw reaches out, from 0 (tucked away) to 1 */
  reach: number;
  eyesClosed: boolean;
  /** Sits on the anchor point with its feet out, instead of standing on it */
  seated: boolean;
}

const STANDING: MothPose = {
  rise: 0,
  waddle: 0,
  lean: 0,
  stride: 0,
  leftFootLift: 0,
  rightFootLift: 0,
  droop: 0,
  tailSwing: 0,
  reach: 0,
  eyesClosed: false,
  seated: false
};

/** The frames of every animation, in playing order */
export const MOTH_POSES = {
  idle: [STANDING, { ...STANDING, eyesClosed: true }],
  walk: [
    { ...STANDING, rise: 1, stride: 12, droop: -2, tailSwing: 0.12 },
    { ...STANDING, rise: 3, waddle: 1, rightFootLift: 4, droop: 2 },
    { ...STANDING, rise: 1, stride: -12, droop: -2, tailSwing: -0.12 },
    { ...STANDING, rise: 3, waddle: -1, leftFootLift: 4, droop: 2 }
  ],
  sit: [{ ...STANDING, seated: true }],
  interact: [
    { ...STANDING, lean: -1, reach: 0.3, droop: 1 },
    { ...STANDING, lean: 1, reach: 0.7, droop: -1 },
    { ...STANDING, lean: 2, reach: 1, droop: -2 }
  ]
} as const satisfies Record<string, readonly MothPose[]>;

export type MothAnimation = keyof typeof MOTH_POSES;
