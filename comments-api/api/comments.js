// Vercel function: GET lists a post's comments, POST adds one.
import { vercelHandler } from "../lib/vercel.js";

export default vercelHandler("comments");
