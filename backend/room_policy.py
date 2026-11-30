"""Pure room-policy decisions; host is exempt from the private-room camera rule."""
from datetime import timedelta

MAX_PARTICIPANTS = 25  # Includes the host.
CAMERA_PAUSE_SECONDS = 180
CAMERA_JOIN_SECONDS = 20


def room_capacity(room):
    """Only explicit direct rooms have two seats; legacy/group rooms keep 25."""
    return 2 if room.get("max_participants") == 2 else MAX_PARTICIPANTS


def camera_required(room, participant):
    return room.get("kind", "private") == "private" and participant.get("role") != "host"


def camera_action(room, participant, camera_on, at):
    if not camera_required(room, participant):
        return "exempt"
    deadline = participant.get("camera_pause_deadline")
    if deadline and at >= deadline:
        return "waiting"
    if participant.get("awaiting_camera"):
        if camera_on:
            return "ready"
        return "waiting" if at >= participant["camera_join_deadline"] else "joining"
    if camera_on:
        return "resume" if deadline else "ready"
    return "paused" if deadline else "start_pause"


def pause_deadline(participant, at):
    # Repeated requests/reconnects never extend an existing pause.
    return participant.get("camera_pause_deadline") or at + timedelta(seconds=CAMERA_PAUSE_SECONDS)
