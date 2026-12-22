import axios from "axios";
import { fetch } from "./server";

export const client = axios.create({
  baseURL: "/api",
  timeout: 5000,
  adapter: "fetch", // only for the demo: send all requests
  env: { fetch }, //   to the practice server
});
