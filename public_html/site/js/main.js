import { initApp } from "./app.js";

const root = document.getElementById("app");

if (!root) {
  throw new Error("Root element #app not found");
}

initApp(root);
