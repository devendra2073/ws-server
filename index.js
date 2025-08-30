const { Server } = require("socket.io");
const https = require("https");
const path = require("path");
const fs = require("fs");
const ip = require("ip");

const HOST = ip.address();
const PORT = 3340;

// Load SSL cert + key (use Let's Encrypt in production, or self-signed for local dev)
const options = {
  key: fs.readFileSync("./server.key"),
  cert: fs.readFileSync("./server.cert")
};

// Create HTTPS server
const server = https.createServer(options);

// Attach Socket.IO
const io = new Server(server, {
  cors: { origin: "*" }
});

// Users list (username -> socketId)
let users = {};

io.on("connection", (socket) => {
  console.log("✅ User connected:", socket.id);

  // User registration
  socket.on("register", (username) => {
    users[username] = socket.id;
    console.log(`🟢 ${username} registered with SID ${socket.id}`);
    console.log(users);
  });

  // Private message handler
  socket.on("privateMessage", ({ to, message }) => {
    const targetId = users[to];
    if (targetId) {
      io.to(targetId).emit("privateMessage", {
        from: socket.id,
        message
      });
      console.log(`📩 Message from ${socket.id} to ${to}: ${message}`);
    }
  });

  // Handle disconnect
  socket.on("disconnect", () => {
    for (let username in users) {
      if (users[username] === socket.id) {
        console.log(`❌ ${username} disconnected`);
        delete users[username];
      }
    }
  });
});

// Start server
server.listen(PORT, HOST, () => {
  console.log(`🚀 Secure Private Server running on:  https://${HOST}:${PORT}`);
});