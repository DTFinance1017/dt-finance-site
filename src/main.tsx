import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { registrarOrigem } from "./utils/origem";

registrarOrigem();

createRoot(document.getElementById("root")!).render(<App />);
