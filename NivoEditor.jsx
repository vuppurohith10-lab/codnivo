import React, {
  createContext,
  useContext,
  useRef,
  useState,
  useLayoutEffect,
} from "react";
import { snapshotText } from "./nivo-client.js";

const EditorContext = createContext(null);
const RegisterContext = createContext(null);
export function NivoWorkspace({ children }) {
  const [capture, register] = useState(null);
  return (
    <RegisterContext.Provider value={register}>
      <EditorContext.Provider value={capture}>{children}</EditorContext.Provider>
    </RegisterContext.Provider>
  );
}
export function useNivoEditor(read) {
  const register = useContext(RegisterContext);
  const latest = useRef(read);
  useLayoutEffect(() => {
    latest.current = read;
  });
  useLayoutEffect(() => {
    if (!register) return;
    const capture = () => snapshotText(latest.current());
    register(() => capture);
    return () => register((active) => (active === capture ? null : active));
  }, [register]);
}
export const useCurrentEditor = () => useContext(EditorContext);
