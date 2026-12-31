let ws: WebSocket | null = null;

export const setWsConnection = (
  userId: string,
  meetingId: string,
  token: string,
) => {
  // ws = new WebSocket(
  //   `${process.env.NEXT_PUBLIC_WS_BASE_URL}?userId=${userId}&meetingId=${meetingId}&token=${token}`,
  // );
  const params = new URLSearchParams({
    userId,
    meetingId,
    token,
  });

  ws = new WebSocket(
    `${process.env.NEXT_PUBLIC_WS_BASE_URL}?${params.toString()}`,
  );

  return ws;
};

export const getWSConnection = () => ws;

export const closeWsConnection = () => {
  if (!ws) return;

  const currentWs = ws;

  // Clear the reference.
  ws = null;

  // Close only active or connecting sockets.
  if (
    currentWs.readyState === WebSocket.OPEN ||
    currentWs.readyState === WebSocket.CONNECTING
  ) {
    currentWs.close(1000, "Meeting ended");
  }
};
