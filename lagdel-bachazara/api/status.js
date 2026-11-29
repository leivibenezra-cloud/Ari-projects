import { send } from "../server/http.js";
import { configured } from "../server/providers.js";

// What is configured on the server. Names only, never values.
export default function handler(req, res) {
  send(res, 200, {
    ai: configured(),
    accessCode: Boolean(process.env.ACCESS_CODE),
    ncbiKey: Boolean(process.env.NCBI_API_KEY),
    sources: ["Europe PMC", "PubMed", "MedlinePlus"],
  });
}
