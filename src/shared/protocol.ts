/**
 * uuid for players
 */
export type PlayerId = string;

export interface Player {
    playerId: PlayerId;
    playerName: string;
}

export interface ActiveGame {
    folder: string;
    entrypoint: { controller: string; host: string };
}

export interface GameSummary {
    folder: string;
    name: string;
    description: string;
}

export type RegisterResult =
    | { ok: true; playerId: PlayerId }
    | { ok: false; reason: string }

export interface ClientToServerEvents { 
    registerPlayer: (
        playerName: string,
        acknowledge: ( result: RegisterResult ) => void
    ) => void;
    sendGameMessage: (message: { to: PlayerId | 'host' | 'all'; data: unknown }) => void;
    startGame: (gameFolder: string) => void;
    endGame: () => void;
}

export interface ServerToClientEvents {
    playerList: (players: Player[]) => void;
    playerJoined: (player: Player) => void;
    playerLeft: (playerId: PlayerId) => void;
    gameStarted: (game: ActiveGame) => void;
    gameEnded: () => void;
    gameMessage: (message: { from: PlayerId | 'host'; data: unknown }) => void;
}

// stuff sent by the server, client shouldnt change it
export interface SocketData {
    role?: 'host' | 'player';
    playerId: PlayerId;
}

