import type { Participant } from "@repo/types";
import { connections } from "../store/state";
import { labels, types } from "@repo/constants";
import type { Meeting } from "../ws.types";

export function informOthersAboutNewParticipant(
  otherParticipants: Participant[],
  newParticipant: Participant,
) {
  otherParticipants.forEach((participant) => {
    const ws = connections[participant.userId];

    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.INFORM_OTHERS_ABOUT_NEW_PARTICIPANT,
        payload: { newParticipant },
      },
    };

    ws?.send(JSON.stringify(message));
  });
}

export function informNewParticipantAboutOthers(
  otherParticipants: Participant[],
  newParticipant: Participant,
) {
  const ws = connections[newParticipant.userId];
  const message = {
    label: labels.NORMAL_PROCESS,
    data: {
      type: types.INFORM_NEW_PARTICIPANT_ABOUT_OTHERS,
      payload: { otherParticipants, newParticipant },
    },
  };
  ws?.send(JSON.stringify(message));
}

export function informReconnectedParticipantAboutOthers(
  otherParticipants: Participant[],
  reconnectedParticipant: Participant,
) {
  const ws = connections[reconnectedParticipant.userId];
  const message = {
    label: labels.NORMAL_PROCESS,
    data: {
      type: types.INFORM_RECONNECTED_PARTICIPANT_ABOUT_OTHERS,
      payload: { otherParticipants, reconnectedParticipant },
    },
  };
  ws?.send(JSON.stringify(message));
}

export function informOthersAboutLeftParticipant(
  meeting: Meeting,
  leftParticipant: Participant,
) {
  for (const participant of meeting.participants) {
    if (participant.userId === leftParticipant.userId) {
      continue;
    }

    const ws = connections[participant.userId];

    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.INFORM_OTHERS_ABOUT_LEFT_PARTICIPANT,
        payload: { leftParticipant },
      },
    };

    ws?.send(JSON.stringify(message));
  }
}

export function informOthersAboutReconnectedParticipant(
  otherParticipants: Participant[],
  reconnectedParticipant: Participant,
) {
  otherParticipants.forEach((participant) => {
    const ws = connections[participant.userId];

    const message = {
      label: labels.NORMAL_PROCESS,
      data: {
        type: types.INFORM_OTHERS_ABOUT_RECONNECTED_PARTICIPANT,
        payload: { reconnectedParticipant },
      },
    };

    ws?.send(JSON.stringify(message));
  });
}

export function handleIsAlreadyParticipant(
  participant: Participant,
  meeting: Meeting,
) {
  const otherParticipants = meeting.participants.filter(
    (p) => p.userId !== participant.userId,
  );

  // If reconnectedParticipant is a host - host=true will already be set because here we're deriving the reconnectedParticipant from saved meeting info
  const reconnectedParticipant = meeting.participants.find(
    (p) => p.userId === participant.userId,
  );
  if (!reconnectedParticipant) return;

  // if (meeting.host?.userId === reconnectedParticipant.userId) {
  //   // participant.isHost = true;

  //   const ws = connections[reconnectedParticipant.userId];
  //   const message = {
  //     label: labels.NORMAL_PROCESS,
  //     data: {
  //       type: types.CONNECT_HOST,
  //       payload: { host: reconnectedParticipant },
  //     },
  //   };

  //   // Notify the host about himself
  //   ws?.send(JSON.stringify(message));
  // }

  // Inform others about reconnectedParticipant
  informOthersAboutReconnectedParticipant(
    otherParticipants,
    reconnectedParticipant,
  );

  // inform reconnectedParticipant about others
  informReconnectedParticipantAboutOthers(
    otherParticipants,
    reconnectedParticipant,
  );
}

export function informParticipantsAboutMeetingEnded(meeting: Meeting) {
  for (const participant of meeting.participants) {
    const ws = connections[participant.userId];

    if (!ws || ws.readyState !== WebSocket.OPEN) {
      continue;
    }

    ws.send(
      JSON.stringify({
        label: labels.NORMAL_PROCESS,
        data: {
          type: types.MEETING_ENDED,
          payload: {
            meetingId: meeting.meetingId,
            reason: "MEETING_ENDED: Host left the meeting.",
          },
        },
      }),
    );
  }
}
