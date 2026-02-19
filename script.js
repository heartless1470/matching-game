// Game configuration
const LEVEL_CONFIG = {
    1: { cards: 4, symbol: '🌟' },      // 2x2
    2: { cards: 9, symbol: '🎨' },      // 3x3
    3: { cards: 16, symbol: '🎭' },     // 4x4
    4: { cards: 25, symbol: '🎪' },     // 5x5
    5: { cards: 36, symbol: '🎬' },     // 6x6
    6: { cards: 49, symbol: '🎸' },     // 7x7
    7: { cards: 64, symbol: '🎯' },     // 8x8
    8: { cards: 81, symbol: '🎲' },     // 9x9
    9: { cards: 100, symbol: '🎮' },    // 10x10
    10: { cards: 121, symbol: '🎨' }    // 11x11
};

const EMOJIS = [
    '🍎', '🍊', '🍋', '🍌', '🍉', '🍓', '🫐', '🍒', '🍑', '🥭',
    '🍍', '🥥', '🥝', '🍅', '🍆', '🥑', '🥦', '🥬', '🌽', '🌶️',
    '🥒', '🥔', '🍠', '🥐', '🍞', '🥖', '🥨', '🧀', '🍗', '🍖',
    '🌭', '🍔', '🍟', '🍕', '🥪', '🥙', '🧆', '🌮', '🌯', '🥗',
    '🥘', '🍝', '🍜', '🍲', '🍛', '🍣', '🍱', '🥟', '🦪', '🍤',
    '⚽', '🏀', '🏈', '⚾', '🥎', '🎾', '🏐', '🏉', '🥏', '🎳'
];

class MatchingGame {
    constructor() {
        this.currentMode = 'levels';
        this.currentLevel = 1;
        this.gameBoard = null;
        this.cards = [];
        this.flipped = [];
        this.matched = [];
        this.moveCount = 0;
        this.isProcessing = false;
        this.canFlip = true;

        // Endless mode properties
        this.endlessScore = 0;
        this.endlessLives = 5;
        this.endlessCards = [];
        this.endlessFlipped = [];
        this.endlessMatched = [];
        this.endlessMoveCount = 0;
        this.endlessCardCount = 6;
        this.isProcessingEndless = false;
        this.canFlipEndless = true;
        this.endlessGameActive = false;

        this.initializeEventListeners();
        this.startLevelsMode();
    }

    initializeEventListeners() {
        // Mode switching
        document.getElementById('modeBtn').addEventListener('click', () => this.switchMode('levels'));
        document.getElementById('endlessBtn').addEventListener('click', () => this.switchMode('endless'));

        // Level mode buttons
        document.getElementById('nextLevelBtn').addEventListener('click', () => this.nextLevel());
        document.getElementById('retryLevelBtn').addEventListener('click', () => this.retryLevel());
        document.getElementById('restartGameBtn').addEventListener('click', () => this.startLevelsMode());
        document.getElementById('tryEndlessBtn').addEventListener('click', () => this.switchMode('endless'));

        // Endless mode buttons
        document.getElementById('startEndlessBtn').addEventListener('click', () => this.beginEndlessGame());
        document.getElementById('pauseEndlessBtn').addEventListener('click', () => this.pauseEndlessGame());
        document.getElementById('resumeEndlessBtn').addEventListener('click', () => this.resumeEndlessGame());
        document.getElementById('quitEndlessBtn').addEventListener('click', () => this.prepareEndlessMode());
        document.getElementById('retryEndlessBtn').addEventListener('click', () => this.prepareEndlessMode());
        document.getElementById('goToLevelsBtn').addEventListener('click', () => this.switchMode('levels'));
    }

    switchMode(mode) {
        this.currentMode = mode;
        this.hideAllModals();

        if (mode === 'levels') {
            document.getElementById('levelsMode').classList.add('active');
            document.getElementById('endlessMode').classList.remove('active');
            document.getElementById('modeBtn').classList.add('active');
            document.getElementById('endlessBtn').classList.remove('active');
            
            if (this.currentLevel === 1 && this.moveCount === 0) {
                this.startLevelsMode();
            }
        } else {
            document.getElementById('endlessMode').classList.add('active');
            document.getElementById('levelsMode').classList.remove('active');
            document.getElementById('endlessBtn').classList.add('active');
            document.getElementById('modeBtn').classList.remove('active');
            this.prepareEndlessMode();
        }
    }

    startLevelsMode() {
        this.currentLevel = 1;
        this.moveCount = 0;
        this.playLevel(1);
    }

    playLevel(level) {
        this.currentLevel = level;
        this.moveCount = 0;
        this.flipped = [];
        this.matched = [];
        this.isProcessing = false;
        this.canFlip = true;

        const config = LEVEL_CONFIG[level];
        this.setupLevelBoard(config.cards);
        this.updateLevelUI();
        this.hideAllModals();
    }

    setupLevelBoard(cardCount) {
        this.gameBoard = document.getElementById('gameBoard');
        this.gameBoard.innerHTML = '';
        this.cards = [];

        // Create pairs of cards
        let pairs = cardCount / 2;
        let hasJoker = cardCount % 2 !== 0;
        
        const selectedEmojis = this.getRandomEmojis(Math.floor(pairs));
        const cardValues = [...selectedEmojis, ...selectedEmojis];
        
        // Add joker if odd number
        if (hasJoker) {
            cardValues.push('🃏');
        }

        // Shuffle the cards
        this.shuffleArray(cardValues);

        // Set grid columns - perfect square
        const columns = Math.sqrt(cardCount);
        this.gameBoard.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

        // Create card elements
        cardValues.forEach((emoji, index) => {
            const card = document.createElement('button');
            card.className = 'card';
            card.dataset.value = emoji;
            card.dataset.index = index;
            card.dataset.isJoker = emoji === '🃏';
            card.textContent = '?';

            card.addEventListener('click', () => this.flipCard(card));
            this.gameBoard.appendChild(card);
            this.cards.push(card);
        });
    }

    getRandomEmojis(count) {
        const shuffled = [...EMOJIS].sort(() => Math.random() - 0.5);
        return shuffled.slice(0, count);
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    flipCard(card) {
        if (!this.canFlip || this.isProcessing) return;
        if (card.classList.contains('flipped') || card.classList.contains('matched')) return;

        card.classList.add('flipped');
        card.textContent = card.dataset.value;
        this.flipped.push(card);

        if (this.flipped.length === 2) {
            this.isProcessing = true;
            this.canFlip = false;
            this.moveCount++;
            this.updateLevelUI();

            setTimeout(() => this.checkMatch(), 600);
        }
    }

    checkMatch() {
        const [card1, card2] = this.flipped;

        // Check if either card is a joker - jokers never match
        const isJoker1 = card1.dataset.isJoker === 'true';
        const isJoker2 = card2.dataset.isJoker === 'true';

        if (!isJoker1 && !isJoker2 && card1.dataset.value === card2.dataset.value) {
            // Match found (only if neither is a joker)
            card1.classList.add('matched');
            card2.classList.add('matched');
            this.matched.push(card1, card2);
            this.flipped = [];

            // Count total non-joker cards
            const totalNonJokerCards = this.cards.filter(c => c.dataset.isJoker !== 'true').length;
            
            if (this.matched.length === totalNonJokerCards) {
                this.levelComplete();
            } else {
                this.isProcessing = false;
                this.canFlip = true;
            }
        } else {
            // No match
            card1.classList.remove('flipped');
            card2.classList.remove('flipped');
            card1.textContent = '?';
            card2.textContent = '?';
            this.flipped = [];

            this.isProcessing = false;
            this.canFlip = true;
        }
    }

    levelComplete() {
        setTimeout(() => {
            document.getElementById('completedLevel').textContent = this.currentLevel;
            document.getElementById('completedMoves').textContent = this.moveCount;
            document.getElementById('levelCompleteModal').classList.remove('hidden');
        }, 300);
    }

    nextLevel() {
        if (this.currentLevel < 10) {
            this.playLevel(this.currentLevel + 1);
        } else {
            this.allLevelsComplete();
        }
    }

    retryLevel() {
        this.playLevel(this.currentLevel);
    }

    allLevelsComplete() {
        document.getElementById('gameOverModal').classList.remove('hidden');
    }

    updateLevelUI() {
        document.getElementById('currentLevel').textContent = this.currentLevel;
        document.getElementById('moveCount').textContent = this.moveCount;
        document.getElementById('matchedCount').textContent = this.matched.length;
    }

    // ============= ENDLESS MODE =============

    prepareEndlessMode() {
        this.endlessScore = 0;
        this.endlessTime = 60;
        this.endlessMoveCount = 0;
        this.endlessCardCount = 64;
        this.endlessGameActive = false;
        this.endlessFlipped = [];
        this.endlessMatched = [];
        this.isProcessingEndless = false;
        this.canFlipEndless = false;
        this.endlessTimerInterval = null;

        this.setupEndlessBoard();
        this.updateEndlessUI();
        this.hideAllModals();
        
        // Show start button and hide pause button
        document.getElementById('startEndlessBtn').style.display = 'inline-block';
        document.getElementById('pauseEndlessBtn').style.display = 'none';
        
        // Show game board
        document.getElementById('gameBoard2').classList.remove('hidden');
    }

    beginEndlessGame() {
        document.getElementById('startEndlessBtn').style.display = 'none';
        document.getElementById('pauseEndlessBtn').style.display = 'inline-block';
        this.endlessGameActive = true;
        this.canFlipEndless = true;
        
        // Flash cards at start
        this.flashAllCards();
        
        // Start timer after cards are revealed
        setTimeout(() => this.startEndlessTimer(), 3700);
    }

    pauseEndlessGame() {
        if (this.endlessGameActive) {
            this.endlessGameActive = false;
            clearInterval(this.endlessTimerInterval);
            document.getElementById('pausedTime').textContent = this.endlessTime;
            document.getElementById('pauseEndlessModal').classList.remove('hidden');
        }
    }

    resumeEndlessGame() {
        this.endlessGameActive = true;
        document.getElementById('pauseEndlessModal').classList.add('hidden');
        this.startEndlessTimer();
    }

    setupEndlessBoard() {
        const gameBoard = document.getElementById('gameBoard2');
        gameBoard.innerHTML = '';
        this.endlessCards = [];

        // Create pairs
        const pairs = this.endlessCardCount / 2;
        const selectedEmojis = this.getRandomEmojis(pairs);
        const cardValues = [...selectedEmojis, ...selectedEmojis];

        this.shuffleArray(cardValues);

        const columns = Math.ceil(Math.sqrt(this.endlessCardCount));
        gameBoard.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

        cardValues.forEach((emoji, index) => {
            const card = document.createElement('button');
            card.className = 'card';
            card.dataset.value = emoji;
            card.dataset.index = index;
            card.textContent = '?';

            card.addEventListener('click', () => this.flipEndlessCard(card));
            gameBoard.appendChild(card);
            this.endlessCards.push(card);
        });
    }

    flashAllCards() {
        this.endlessCards.forEach(card => {
            card.classList.add('flashing');
            card.textContent = card.dataset.value;
            card.classList.add('flipped');
        });
        
        setTimeout(() => {
            this.endlessCards.forEach(card => {
                card.classList.remove('flipped');
                card.textContent = '?';
                card.classList.remove('flashing');
            });
        }, 3500);
    }

    flipEndlessCard(card) {
        if (!this.canFlipEndless || this.isProcessingEndless || !this.endlessGameActive) return;
        if (card.classList.contains('flipped') || card.classList.contains('matched')) return;

        card.classList.add('flipped');
        card.textContent = card.dataset.value;
        this.endlessFlipped.push(card);

        if (this.endlessFlipped.length === 2) {
            this.isProcessingEndless = true;
            this.canFlipEndless = false;
            this.endlessMoveCount++;
            this.updateEndlessUI();

            setTimeout(() => this.checkEndlessMatch(), 600);
        }
    }

    checkEndlessMatch() {
        const [card1, card2] = this.endlessFlipped;

        if (card1.dataset.value === card2.dataset.value) {
            // Match found
            card1.classList.add('matched');
            card2.classList.add('matched');
            this.endlessMatched.push(card1, card2);
            this.endlessScore += 10;
            this.endlessTime += 5;
            this.endlessFlipped = [];

            this.updateEndlessUI();

            // Replace matched cards with new ones after a delay
            setTimeout(() => this.replaceMatchedCards(card1, card2), 800);

            this.isProcessingEndless = false;
            this.canFlipEndless = true;
        } else {
            // No match
            card1.classList.remove('flipped');
            card2.classList.remove('flipped');
            card1.textContent = '?';
            card2.textContent = '?';
            this.endlessFlipped = [];

            this.isProcessingEndless = false;
            this.canFlipEndless = true;
        }
    }

    replaceMatchedCards(card1, card2) {
        const newEmojis = this.getRandomEmojis(2);
        
        // Replace first matched card
        card1.classList.remove('matched');
        card1.dataset.value = newEmojis[0];
        card1.textContent = newEmojis[0];
        card1.classList.add('flipped', 'flashing');
        setTimeout(() => {
            card1.classList.remove('flipped', 'flashing');
            card1.textContent = '?';
        }, 2500);

        // Replace second matched card
        card2.classList.remove('matched');
        card2.dataset.value = newEmojis[1];
        card2.textContent = newEmojis[1];
        card2.classList.add('flipped', 'flashing');
        setTimeout(() => {
            card2.classList.remove('flipped', 'flashing');
            card2.textContent = '?';
        }, 2500);

        // Remove from matched array to allow them to be matched again
        const index1 = this.endlessMatched.indexOf(card1);
        const index2 = this.endlessMatched.indexOf(card2);
        if (index1 !== -1) this.endlessMatched.splice(index1, 1);
        if (index2 !== -1) this.endlessMatched.splice(index2, 1);
    }

    addMoreCards() {
        this.endlessCardCount += 4;
        const gameBoard = document.getElementById('gameBoard2');
        
        // Get current emoji pairs
        const pairs = (this.endlessCardCount / 2) - (this.endlessCardCount / 2 - 2);
        const newPairs = 2;
        const newEmojis = this.getRandomEmojis(newPairs);
        
        // Add new cards
        newEmojis.forEach(emoji => {
            // Add 2 new cards
            [0, 1].forEach(() => {
                const card = document.createElement('button');
                card.className = 'card';
                card.dataset.value = emoji;
                card.textContent = emoji;
                card.classList.add('flipped', 'flashing');
                card.addEventListener('click', () => this.flipEndlessCard(card));
                gameBoard.appendChild(card);
                this.endlessCards.push(card);
                
                // Flip back after showing
                setTimeout(() => {
                    card.classList.remove('flipped', 'flashing');
                    card.textContent = '?';
                }, 2500);
            });
        });

        // Reorganize grid
        const columns = Math.ceil(Math.sqrt(this.endlessCardCount));
        gameBoard.style.gridTemplateColumns = `repeat(${columns}, 1fr)`;

        this.endlessMatched = [];
        this.updateEndlessUI();
    }

    endlessGameOver() {
        this.endlessGameActive = false;
        clearInterval(this.endlessTimerInterval);
        setTimeout(() => {
            document.getElementById('finalScore').textContent = this.endlessScore;
            document.getElementById('matchedPairs').textContent = this.endlessMatched.length / 2;
            document.getElementById('gameOverEndlessModal').classList.remove('hidden');
        }, 300);
    }

    startEndlessTimer() {
        this.endlessTimerInterval = setInterval(() => {
            if (this.endlessGameActive) {
                this.endlessTime--;
                this.updateEndlessUI();
                
                if (this.endlessTime <= 0) {
                    this.endlessGameOver();
                }
            }
        }, 1000);
    }

    updateEndlessUI() {
        document.getElementById('score').textContent = this.endlessScore;
        document.getElementById('time').textContent = this.endlessTime;
        document.getElementById('cardCount').textContent = this.endlessCardCount;
        document.getElementById('endlessMoves').textContent = this.endlessMoveCount;
    }

    hideAllModals() {
        document.getElementById('levelCompleteModal').classList.add('hidden');
        document.getElementById('gameOverModal').classList.add('hidden');
        document.getElementById('gameOverEndlessModal').classList.add('hidden');
    }
}

// Initialize game when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new MatchingGame();
});
