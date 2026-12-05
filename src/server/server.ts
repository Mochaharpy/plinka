import express from 'express';
import http from 'http';
import fs from 'fs/promises';
import path from 'path';
import { randomUUID } from 'crypto';
import { Bonjour } from 'bonjour-service';
import { Server } from 'socket.io';

import type {
    ActiveGame,
    ClientToServerEvents,
    ServerToClientEvents,
    Player,
    PlayerId,
    SocketData,
    GameSummary,
} from '../shared/protocol.js';

const port = Number(process.env.PORT ?? 80);
const distFolder = path.resolve(import.meta.dirname, '../../dist');
const gameFolder = path.join(distFolder, 'games');

interface PlayerRecord {
    player: Player;
    socketId: string;
}

const players = new Map<PlayerId, PlayerRecord>();
let hostSocketId: string | null = null;
let activeGame: ActiveGame | null = null;

const app = express();
const server = http.createServer(app);
const io = new Server<ClientToServerEvents, ServerToClientEvents, SocketData>(
    server,
);

server.listen(port, () => {
    const bonjour = new Bonjour();

    bonjour.publish({
        name: 'plinka',
        type: 'http',
        port: port,
        host: 'game.local',
    });
});

app.use((_request, response, next) => {
    response.setHeader('Access-Control-Allow-Origin', '*');
    next();
});

app.use(express.static(distFolder));

io.on('connection', (socket) => {
    const clientType = socket.handshake.auth.clientType;

    if (clientType) socket.disconnect;
    if (clientType === 'host') {
        if (hostSocketId || hostSocketId !== socket.id) socket.disconnect;

        socket.data.role = 'host';
        hostSocketId = socket.id;
        if (activeGame) {
            socket.emit('gameStarted', activeGame);
        }
    } else if (clientType !== 'player') {
        socket.disconnect;
    }

    socket.on('registerPlayer', (name, acknowledge) => {
        if (socket.data.role) {
            return acknowledge({ ok: false, reason: 'you already joined...' });
        }
        if (typeof name !== 'string') {
            acknowledge({ ok: false, reason: 'why not a string?' });
        }
        for (const record of players.values()) {
            if (record.player.playerName.toLowerCase() == name.toLowerCase()) {
                acknowledge({ ok: false, reason: 'name taken' });
                return;
            }
        }

        const isPlayerNameValid = /^[a-zA-Z0-9]{3,16}$/;

        if (!isPlayerNameValid.test(name)) {
            acknowledge({ ok: false, reason: 'player name not valid' });
        }

        const playerId = randomUUID();
        const player = {
            playerId,
            playerName: name,
        };
        players.set(playerId, { player, socketId: socket.id });

        socket.data.role = 'player';
        socket.data.playerId = playerId;
        acknowledge({ ok: true, playerId });

        if (hostSocketId) io.to(hostSocketId).emit('playerJoined', player);
        if (activeGame) socket.emit('gameStarted', activeGame);
    });

    socket.on('startGame', async (gameFolder) => {
        if (socket.data.role !== 'host') return;
    	// check if the game is valid

	});

	socket.on('endGame', () => {
		if (socket.data.role !== 'host') return;
		io.emit('endGame');
	});

	socket.on('disconnect', (socket) => {
		io.to(hostSocketId).emit('removePlayer');
	});
});
