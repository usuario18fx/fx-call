"""Attention is client-reported presence, NEVER capture detection or proof of wrongdoing."""


def attention_snapshot(participant):
    state = participant.get("attention", {})
    return {
        "revision": state.get("revision", 0),
        "introduced": state.get("introduced", False),
        "choice": state.get("choice"),  # None until an explicit decision
        "outside": state.get("outside", False),
        "strikes": state.get("strikes", 0),
        "waiting": state.get("waiting", False),
    }


def transition_attention(state, action):
    next_state = dict(state)
    if action == "lock":
        next_state.update(choice="private", introduced=True)
    elif action == "unlock":
        next_state.update(choice="open", outside=False, introduced=True)
    elif action == "return":
        next_state["outside"] = False
    elif action == "exit" and not state["waiting"]:
        if state["choice"] == "open" or state["outside"]:
            return next_state
        next_state["outside"] = True
        if not state["introduced"]:
            next_state["introduced"] = True  # The introduction is NOT strike one.
        elif state["choice"] == "private":
            next_state["strikes"] = min(3, state["strikes"] + 1)
            next_state["waiting"] = next_state["strikes"] >= 3
    else:
        return next_state
    if next_state != state:
        next_state["revision"] = state["revision"] + 1
    return next_state
