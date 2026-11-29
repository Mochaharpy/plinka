// @ts-ignore
import trieFactory from 'https://esm.sh/trie-prefix-tree';
import { initPlinka } from '../../plinka-sdk.js';

const plinka = initPlinka('host');

const state: GameState & { word: string | null } = {
    playerNameToSocketId: {},
    socketIdToPlayerName: {},
    word: null,
};

const wordFormElement = document.getElementById('word-form') as HTMLFormElement;

plinka.onPlayerAdd((player) => {
    addPlayer(player);
});

plinka.onPlayerRemove((player) => {
    removePlayer(player);
});

plinka.onPlayerList((playerList) => {
    for (const socketId in playerList) {
        if (!Object.hasOwn(playerList, socketId)) continue;

        const playerName = playerList[socketId].playerName;
        addPlayer({ playerName, socketId });
    }
});

function addPlayer(player: Player) {
    state.playerNameToSocketId[player.playerName] = player.socketId;
    state.socketIdToPlayerName[player.socketId] = player.playerName;
}

function removePlayer(player: Player) {
    delete state.playerNameToSocketId[player.playerName];
    delete state.socketIdToPlayerName[player.socketId];
}

class ScrabbleDictionary {
    private dict: any = null;
    public isReady: boolean = false;

    constructor() {
        this.init();
    }

    private async init(): Promise<void> {
        try {
            // Fetch the raw tournament list over the network
            const response = await fetch(
                'https://raw.githubusercontent.com/redbo/scrabble/refs/heads/master/dictionary.txt',
            );

            if (!response.ok)
                throw new Error('Failed to fetch Scrabble wordlist');

            const rawText = await response.text();

            const wordsArray = rawText
                .split(/\r?\n/)
                .map((word) => word.trim().toLowerCase())
                .filter((word) => word.length > 0);

            // Hydrate the trie instance safely using the library factory
            this.dict = trieFactory(wordsArray);
            this.isReady = true;
            console.log(
                `Scrabble dictionary loaded! Total words: ${wordsArray.length}`,
            );
        } catch (error) {
            console.error('Error loading Scrabble wordlist:', error);
        }
    }

    /**
     * Verifies if a word is legal in Scrabble
     */
    public isValidPlay(word: string): boolean {
        if (!this.isReady) {
            console.warn('Dictionary is loading, please wait...');
            return false;
        }
        // CORRECTED: changed to .hasWord() matching the library API
        return this.dict.hasWord(word.trim().toLowerCase());
    }

    /**
     * Helpful for finding anagrams or checking if a word can be built upon
     */
    public isValidPrefix(prefix: string): boolean {
        if (!this.isReady) return false;
        // CORRECTED: verified to be .isPrefix() matching the library API
        return this.dict.isPrefix(prefix.trim().toLowerCase());
    }
}

// --- Usage ---
const scrabble = new ScrabbleDictionary();

wordFormElement.addEventListener('submit', (event) => {
    event.preventDefault();
    const wordFormData = new FormData(wordFormElement);

    const word = wordFormData.get('word')?.toString();
    if (word) {
        if (scrabble.isValidPlay(word)) {
            console.log('hi')
        }
    }
});
