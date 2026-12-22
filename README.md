# AI Chat

A minimalist, monochrome AI chat application built with the MERN stack. It pairs a responsive React interface with an Express API, MongoDB conversation history, and AI responses from Groq.

## Features

- Start conversations and switch between recent chats
- Persist message history in MongoDB
- Keep recent conversation titles and IDs in browser local storage
- Generate replies through Groq using LangChain
- Responsive black-and-white interface
- Separate API and frontend development servers, with a production build served by Express

## Tech stack

- **Frontend:** React, Vite
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **AI:** Groq with LangChain

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- A MongoDB database (local or MongoDB Atlas)
- A Groq API key

## Getting started

1. Install dependencies:
   ``` npm install ```

2. Create a `.env` file in the project root:
   ```
   PORT=3001
   MONGODB_URI=mongodb://127.0.0.1:27017/ai-chat
   MONGODB_URI=mongodb+srv://<db_username>:<db_password>@<cluster-host>/still-chat?retryWrites=true&w=majority
   GROQ_API_KEY=your-groq-api-key
   GROQ_MODEL=openai/gpt-oss-120b
   ```

3. Start the backend and frontend in development mode:
   ``` npm run dev ```

   Open [http://localhost:5173](http://localhost:5173). The Vite development server proxies `/api` requests to the backend at `http://localhost:3001`.

## Production

Build the frontend, then start the Express server:

```
npm run build
npm start
```

The production app is served at [http://localhost:3001](http://localhost:3001).

## API

| Method | Endpoint | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check server health and MongoDB connection status |
| `GET` | `/api/chats/:sessionId` | Load messages for a conversation |
| `POST` | `/api/chat` | Send a message and save the user/assistant exchange |

Example request:
```
{
  "sessionId": "conversation-id",
  "content": "Help me plan a focused week."
}
```

## Data storage

Each conversation is stored in MongoDB as a chat document with a session ID and its messages. The browser stores only recent conversation IDs and display titles in local storage. The MongoDB connection is configured with `MONGODB_URI`.

## Project layout

```
ChatGPT
├── index.js                
│   ├── index.html
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx          
│       ├── main.jsx
│       └── styles.css
├── package.json
└── .gitignore
```
