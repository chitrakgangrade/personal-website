// Vercel function: the delete link from the email. GET shows one button, POST deletes.
import { vercelHandler } from "../lib/vercel.js";

export default vercelHandler("delete");
