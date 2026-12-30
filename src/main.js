import "bootstrap/dist/css/bootstrap.min.css"
import { createApp } from "vue"
import App from "./App.vue"

const bancos = [
  { id: "consorcio", nombre: "Consorcio", sigla: "CO", color: "#0056a6" },
  { id: "creditu", nombre: "Creditú", sigla: "CT", color: "#00857e" },
  { id: "chile", nombre: "Banco de Chile", sigla: "BC", color: "#154791" },
  { id: "estado", nombre: "BancoEstado", sigla: "BE", color: "#c65114" },
  { id: "bice", nombre: "BICE", sigla: "BI", color: "#002d64" },
  { id: "bci", nombre: "Bci", sigla: "Bci", color: "#007e82" },
  { id: "santander", nombre: "Santander", sigla: "SA", color: "#c33337" },
]

createApp(App, { banks: bancos }).mount("#app")
