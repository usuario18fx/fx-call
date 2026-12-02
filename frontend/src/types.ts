export type RoomMode = 'direct' | 'public' | 'multimedia';

export type VideoLayout = 'split' | 'spotlight' | 'gallery' | 'presentation';

export type BackgroundPreset = {
  id: string;
  name: string;
  type: 'blur' | 'image' | 'color' | 'none';
  blurAmount?: number;
  url?: string;
  gradient?: string;
  tag: string;
};

export type AudioDevice = {
  id: string;
  label: string;
  isDefault?: boolean;
};

export type VideoDevice = {
  id: string;
  label: string;
  isDefault?: boolean;
};

export type Participant = {
  id: string;
  name: string;
  role: 'host' | 'co-host' | 'guest';
  avatar: string;
  initials: string;
  isAudioOn: boolean;
  isVideoOn: boolean;
  isSpeaking: boolean;
  isHandRaised: boolean;
  isScreenSharing: boolean;
  connectionQuality: 'excellent' | 'good' | 'poor';
  networkPing: number;
  cameraFeedUrl?: string;
};

export type ChatMessage = {
  id: string;
  senderId: string;
  senderName: string;
  avatar: string;
  text: string;
  timestamp: string;
  isHost?: boolean;
  attachments?: { name: string; size: string; type: string }[];
};

export type ScheduledMeeting = {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  meetingId: string;
  passcode: string;
  hostName: string;
  participantsCount: number;
  isLocked: boolean;
  status: 'upcoming' | 'live' | 'completed';
};

export type MeetingConfig = {
  meetingId: string;
  title: string;
  hostName: string;
  isAudioMuted: boolean;
  isVideoDisabled: boolean;
  isMirrorMode: boolean;
  isHdEnabled: boolean;
  isNoiseCancellationOn: boolean;
  isStudioLightingOn: boolean;
  isTouchUpOn: boolean;
  alwaysShowPreview: boolean;
  selectedMicId: string;
  selectedCamId: string;
  selectedSpeakerId: string;
  activeBackground: string;
};

