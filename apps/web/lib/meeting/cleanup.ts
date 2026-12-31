import { cleanupMediaResources } from "./media-manager";
import { cleanupPeerConnections } from "./peer-manager";
import { closeWsConnection } from "./socket-manager";

export function cleanupMeetingResources() {
  closeWsConnection();
  cleanupPeerConnections();
  cleanupMediaResources();
}
