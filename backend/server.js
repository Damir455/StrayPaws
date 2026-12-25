const config = require("./config");
const { createApp } = require("./app");

async function start() {
  try {
    const app = await createApp();
    app.listen(config.port, () => {
      console.log(`StrayPaws backend running on http://localhost:${config.port}`);
    });
  } catch (error) {
    console.error("Failed to start StrayPaws backend:", error.message);
    process.exit(1);
  }
}

start();
