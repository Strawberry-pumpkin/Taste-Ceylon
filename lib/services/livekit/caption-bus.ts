import type { Caption } from "../live-translation";

type CaptionListener = (caption: Caption) => void;

const MAX_HISTORY = 200;

interface RoomChannel {
  history: Caption[];
  listeners: Set<CaptionListener>;
}

const channels = new Map<string, RoomChannel>();

function getChannel(classId: string): RoomChannel {
  let channel = channels.get(classId);
  if (!channel) {
    channel = { history: [], listeners: new Set() };
    channels.set(classId, channel);
  }
  return channel;
}

/** Pushes a caption received from LiveKit into the client bus for `classId`. */
export function publishRoomCaption(classId: string, caption: Caption) {
  const channel = getChannel(classId);
  const existingIndex = channel.history.findIndex(
    (item) => item.id === caption.id && item.track === caption.track,
  );
  if (existingIndex >= 0) {
    channel.history[existingIndex] = caption;
  } else {
    channel.history.push(caption);
    if (channel.history.length > MAX_HISTORY) channel.history.shift();
  }
  channel.listeners.forEach((listener) => listener(caption));
}

/** Subscribes to captions for `classId`, replaying buffered lines first. */
export function subscribeRoomCaptions(classId: string, listener: CaptionListener): () => void {
  const channel = getChannel(classId);
  for (const item of channel.history) listener(item);
  channel.listeners.add(listener);
  return () => {
    channel.listeners.delete(listener);
  };
}

/** Clears buffered captions when leaving a room. */
export function clearRoomCaptions(classId: string) {
  const channel = channels.get(classId);
  if (!channel) return;
  channel.history.length = 0;
  if (channel.listeners.size === 0) channels.delete(classId);
}
