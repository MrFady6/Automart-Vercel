import { useEffect, useState } from "react";
import { io } from "socket.io-client";

export function useSocket(enabled = true) {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem("automart_token");
    const socketUrl = import.meta.env.VITE_SOCKET_URL || "";
    const isLikelyServerlessOnly =
      typeof window !== "undefined" &&
      window.location.hostname.endsWith("vercel.app") &&
      (!socketUrl || socketUrl.includes("vercel.app"));

    // On Vercel static/serverless frontends without a dedicated socket server,
    // disable socket connection and rely on HTTP polling fallback.
    if (isLikelyServerlessOnly) {
      setSocket(null);
      return undefined;
    }

    if (!enabled || !token) {
      return undefined;
    }

    const instance = io(socketUrl || "http://localhost:5000", {
      auth: { token },
      transports: ["websocket", "polling"],
      reconnectionAttempts: 4,
      timeout: 8000,
    });
    setSocket(instance);

    return () => {
      instance.disconnect();
      setSocket(null);
    };
  }, [enabled]);

  return socket;
}
