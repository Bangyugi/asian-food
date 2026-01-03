import { Server } from "socket.io";
import { Server as HttpServer } from "http";

let io: Server | null = null;

export const initSocket = (httpServer: HttpServer) => {
    io = new Server(httpServer, {
        cors: {
            origin: "*",
            methods: ["GET", "POST"],
        }
    })

    io.on("connection", (socket) => {
        console.log("Client connected", socket.id);
        
        socket.on("disconnect", () => {
            console.log("Client disconnected", socket.id);
        });
    });
    return io;


}

export const getIO = () => {
    if(!io){
        throw new Error("Socket not initialized");
    }
    return io;
};