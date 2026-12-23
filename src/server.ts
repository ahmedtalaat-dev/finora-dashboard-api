import app from "./app.js";

const PORT = process.env.PORT || 5000;

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

// Handle unexpected errors
server.on("error", (error) => {
  console.error("Server error:", error);
  process.exit(1);
});
