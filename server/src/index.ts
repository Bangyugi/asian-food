import 'dotenv/config'; // Load environment variables first
import { createServer } from 'http';
import app from './app';
import { initSocket } from './lib/socket';
import prisma from './lib/prisma';

const startServer = async () => {
  try {
    const httpServer = createServer(app);
  
    initSocket(httpServer);

    const port = process.env.PORT || 3000;

    httpServer.listen(port, () => {
      console.log(`🚀 Server running on port ${port}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
};

startServer();