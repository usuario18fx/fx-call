export type AudiencePermission = { participantIdentity: string; allowAll: boolean; allowedTrackSids: string[] };

/** Denied viewers receive audio only. Unknown/new viewers get no tracks until listed. */
export function cameraAudiencePermissions(identities: string[], hiddenFrom: string[], microphoneSids: string[]): AudiencePermission[] {
  const hidden = new Set(hiddenFrom);
  return identities.map((participantIdentity) => ({
    participantIdentity,
    allowAll: !hidden.has(participantIdentity),
    allowedTrackSids: hidden.has(participantIdentity) ? [...microphoneSids] : [],
  }));
}
