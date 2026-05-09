import { useEffect, useState } from "react";
import { io } from "socket.io-client";

const fallbackSocketUrl = import.meta.env.PROD ? window.location.origin : "http://localhost:5001";

export function useSocket(enabled = true) {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("automart_token");
    if (!enabled || !token) {
      return undefined;
    }

    const instance = io(import.meta.env.VITE_SOCKET_URL || fallbackSocketUrl, {
      auth: { token },
    });
    setSocket(instance);

    return () => {
      instance.disconnect();
      setSocket(null);
    };
  }, [enabled]);

  return socket;
}
