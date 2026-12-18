import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import { registrarOrigem } from "./utils/origem";
import { iniciarMedicao } from "./utils/analytics";

registrarOrigem();
iniciarMedicao();

createRoot(document.getElementById("root")!).render(<App />);
