/** The house photograph (portrait, 720 x 960). Keep it under about 24rem wide so it stays sharp. */
export const DOG_PHOTO = {
  src: "/images/goldie-bhai.webp",
  alt: "A smiling golden dog sitting indoors and looking straight at the camera",
  width: 720,
  height: 960,
} as const;

/** A square crop of the face, for link previews. */
export const SHARE_PHOTO = {
  url: "/images/goldie-share.jpg",
  alt: "A smiling golden dog looking at the camera",
  width: 720,
  height: 720,
} as const;
