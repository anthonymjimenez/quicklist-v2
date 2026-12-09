import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { BrowserRouter as Router } from "react-router-dom";
import { ItemProvider } from "./context/Items/ItemContext";
import "bootstrap/dist/css/bootstrap.css";
import "./index.css";

createRoot(document.getElementById("root")).render(
  <Router>
    <ItemProvider>
      <App />
    </ItemProvider>
  </Router>
);
