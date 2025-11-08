import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

createRoot(document.getElementById("quiz-root")).render(<App />);

export { App };
export default App;
