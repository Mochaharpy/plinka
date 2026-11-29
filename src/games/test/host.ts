import { add } from './helper.js';
import { initPlinka } from '../plinka-sdk.js';

const plinka = initPlinka('host');

const state: {
    playerNameToSocketId: Record<string, string>;
    socketIdToPlayerName: Record<string, string>;
} = {  
    playerNameToSocketId: {},
    socketIdToPlayerName: {},
};

const playerLeaderboardElement = document.getElementById('player-leaderboard') as HTMLUListElement;
const playerCardTemplateElement = document.getElementById('player-card-template') as HTMLTemplateElement;

document.addEventListener('DOMContentLoaded', () => {
    plinka.playerList();
});

plinka.onPlayerAdd((player, senderId) => {
    addPlayer(player);
});

plinka.onPlayerRemove((player, senderId) => {
    removePlayer(player);
});

plinka.onPlayerList((playerList) => {
    for (const socketId in playerList) {
        if (!Object.hasOwn(playerList, socketId)) continue;

        const playerName = playerList[socketId].playerName;
        addPlayer({ playerName, socketId });
    }
});

plinka.onGamePacket((packet: Packet) => {
    if (packet.payload.action === 'button_clicked' && packet.senderId) {
        const playerCard = playerLeaderboardElement.querySelector(`[socketId="${packet.senderId}"]`) as HTMLLIElement;
        if (!playerCard) return;

        const playerScore = playerCard.querySelector('.score') as HTMLSpanElement;
        let score = Number(playerScore.textContent);
        score = add(score, 1);

        playerCard.style.setProperty('--score', score.toString());
        playerScore.textContent = score.toString();
    }
});

function addPlayer(player: Player) {
    state.playerNameToSocketId[player.playerName] = player.socketId;
    state.socketIdToPlayerName[player.socketId] = player.playerName;

    addPlayerCard(player);
}

function removePlayer(player: Player) {
    delete state.playerNameToSocketId[player.playerName];
    delete state.socketIdToPlayerName[player.socketId];

    const playerCard = playerLeaderboardElement.querySelector(`[socketId="${player.socketId}"]`);
    playerCard?.remove();
}

function addPlayerCard(player: Player) {
    const clone = document.importNode(playerCardTemplateElement.content, true);
    const playerCard = clone.querySelector('.player-card') as HTMLLIElement;

    const playerName = playerCard.querySelector('.player-name') as HTMLSpanElement;
    const playerScore = playerCard.querySelector('.score') as HTMLSpanElement;

    playerName.innerText = player.playerName;
    playerScore.innerText = '0';
    playerCard.setAttribute('socketId', player.socketId);
    playerCard.setAttribute('playerName', player.playerName);

    playerCard.style.setProperty('--score', '0');

    playerLeaderboardElement.appendChild(playerCard);
}