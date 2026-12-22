import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import { ChatGroq } from "@langchain/groq";
import { AIMessage, HumanMessage } from "@langchain/core/messages";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = Number(process.env.PORT) || 3001;
const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), "client", "dist");

app.use(express.json({ limit: "1mb" }));

const chatSchema = new mongoose.Schema({
  sessionId: { type: String, required: true, unique: true, index: true },
  messages: [{
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },
  }],
}, { timestamps: true });

const Chat = mongoose.models.Chat || mongoose.model("Chat", chatSchema);

const llm = process.env.GROQ_API_KEY
  ? new ChatGroq({
      model: process.env.GROQ_MODEL || "openai/gpt-oss-120b",
      apiKey: process.env.GROQ_API_KEY,
    })
  : null;

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", database: mongoose.connection.readyState === 1 });
});

app.get("/api/chats/:sessionId", async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: "MongoDB is not connected. Set MONGODB_URI to enable chat history." });
    }

    const chat = await Chat.findOne({ sessionId: req.params.sessionId }).lean();
    return res.json({ messages: chat?.messages ?? [] });
  } catch (error) {
    return next(error);
  }
});

app.post("/api/chat", async (req, res, next) => {
  try {
    const { sessionId, content } = req.body ?? {};
    if (typeof sessionId !== "string" || sessionId.length > 100 || !sessionId.trim()) {
      return res.status(400).json({ error: "A valid sessionId is required." });
    }
    if (typeof content !== "string" || !content.trim() || content.length > 10000) {
      return res.status(400).json({ error: "Message must be between 1 and 10,000 characters." });
    }
    if (!llm) {
      return res.status(503).json({ error: "AI is not configured. Set GROQ_API_KEY in your .env file." });
    }
    if (mongoose.connection.readyState !== 1) {
      return res.status(503).json({ error: "MongoDB is not connected. Set MONGODB_URI to enable chat history." });
    }

    const chat = await Chat.findOne({ sessionId });
    const previousMessages = chat?.messages.slice(-40) ?? [];
    const response = await llm.invoke([
      ...previousMessages.map((message) => message.role === "user"
        ? new HumanMessage(message.content)
        : new AIMessage(message.content)),
      new HumanMessage(content.trim()),
    ]);

    const answer = typeof response.content === "string"
      ? response.content
      : response.content.map((part) => typeof part === "string" ? part : "").join("");
    if (!answer.trim()) {
      return res.status(502).json({ error: "The AI returned an empty response. Please try again." });
    }

    const updatedChat = chat ?? new Chat({ sessionId, messages: [] });
    updatedChat.messages.push(
      { role: "user", content: content.trim() },
      { role: "assistant", content: answer },
    );
    await updatedChat.save();

    return res.json({
      answer,
      messages: updatedChat.messages.slice(-40),
    });
  } catch (error) {
    return next(error);
  }
});

app.use(express.static(clientDist));
app.get("/{*path}", (_req, res) => {
  res.sendFile(path.join(clientDist, "index.html"), (error) => {
    if (error) res.status(404).send("Client app is not built. Run npm run build first.");
  });
});

app.use((error, _req, res, _next) => {
  console.error("Request failed:", error);
  res.status(500).json({ error: "Something went wrong while processing your request." });
});

async function start() {
  if (process.env.MONGODB_URI) {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("Connected to MongoDB.");
  } else {
    console.warn("MONGODB_URI is not set; chat history and chat requests are unavailable.");
  }

  app.listen(port, () => {
    console.log(`Chat server listening on http://localhost:${port}`);
  });
}

start().catch((error) => {
  console.error("Failed to start the server:", error);
  process.exitCode = 1;
});
