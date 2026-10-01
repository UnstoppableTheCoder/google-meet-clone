import { useMeeting } from "@/store/meeting";

export function getUsername(recipientId: string) {
  const otherParticipants = useMeeting.getState().otherParticipants;
  const currentParticipant = useMeeting.getState().currentParticipant;
  if (!currentParticipant) return;

  const allParticipants = [currentParticipant, ...otherParticipants];

  const participant = allParticipants.find((p) => p.userId === recipientId);
  return participant?.username;
}
