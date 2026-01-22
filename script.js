const SELECTION_DELAY = 0.5;
const PREPARE_DELAY = 4;

const BEFORE_START_STAGE = 1;
const PREPARE_STAGE = 2;
const SELECTION_STAGE = 3;
const AFTER_ROUND_STAGE = 4;

const PAPER = 1;
const STONE = 2;
const SCISSORS = 3;

const GAME_STATE = {
    /**
     * BEFORE_START - перший стан
     * PREPARE_DELAY - відлік для підгтовки до вибору
     * SELECTION_DELAY - відлік для вибору 
     * AFTER_ROUND -  раунд закінчився
     */
    stage: undefined,
    user_selection: undefined,
    cpu_selection: undefined,
    rounds: [],

    setStage: function (st) {
        this.stage = st;
    },
    setUserSelection: function (us) {
        this.user_selection = us;
    },
    setCpuSelection: function (cu) {
        this.cpu_selection = cu;
    },
    newRound: function () {
        this.stage = undefined;
        this.rounds.push({
            cpu: this.cpu_selection,
            user: this.user_selection
        });
        this.user_selection = undefined;
        this.cpu_selection = undefined;
    },
    saveToStorage: function() {
        localStorage.setItem('games', JSON.stringify(this.rounds.filter(game=>game.cpu||game.user)))
    },
    loadFromStorage: function() {
        this.rounds = JSON.parse(localStorage.getItem('games')||'[]');
        this.rounds.forEach(game => {
                addGameToUIGameList({
                    "cpu_selection":game.cpu,
                    "user_selection": game.user
                })
        })
    }
};



const CPU_STATE = {
    angle: 0,
    blind_window: false,
    user_selection: undefined,
    dropAll: function () {
        this.blind_window = false;
        this.user_selection = undefined;
    }
}

function selectionToImage(selection) {
    return {
        [STONE]: 'images/stone.png',
        [PAPER]: 'images/paper.png',
        [SCISSORS]: 'images/scissors.png',
        [undefined]: 'images/noselect.png'
    }[selection];
}

function addGameToUIGameList(game) {
    const gameList = document.querySelector('#game-list');
    const row = document.createElement('div');
    row.classList.add('game-list-row');
    const cpu = document.createElement('div');
    const user = document.createElement('div');
    cpu.classList.add('w50');
    user.classList.add('w50');

    const userSelectionImage = document.createElement('img');
    userSelectionImage.src = selectionToImage(game.user_selection);
    userSelectionImage.classList.add('game-list-image');

    const cpuSelectionImage = document.createElement('img');
    cpuSelectionImage.src = selectionToImage(game.cpu_selection);
    cpuSelectionImage.classList.add('game-list-image');

    cpu.appendChild(cpuSelectionImage);
    user.appendChild(userSelectionImage);
    row.appendChild(cpu);
    row.append(user);
    gameList.appendChild(row);

    if(game.cpu_selection==selectBetterThan(game.user_selection)) {
        row.classList.add('game-list-row-looser')
    } else if(game.cpu_selection==game.user_selection) {
        row.classList.add('game-list-row-noonewin');
    } else {
        row.classList.add('game-list-row-winner')
    }

}

function startRotateCpuOptions(htmlElement) {
    const images = htmlElement.querySelectorAll('img');

    const i = setInterval(() => {
        CPU_STATE.angle = CPU_STATE.angle + 5;
        htmlElement.style.transform = `rotate(${CPU_STATE.angle}deg)`
        images.forEach(i => i.style.transform = `rotate(${-CPU_STATE.angle}deg)`)
        if (GAME_STATE.stage == AFTER_ROUND_STAGE || GAME_STATE.stage == BEFORE_START_STAGE)
            clearInterval(i);
    }, 1)
}

function userSelect(some) {
    if (!(GAME_STATE.stage === PREPARE_STAGE || GAME_STATE.stage === SELECTION_STAGE)) return;
    if (GAME_STATE.user_selection !== undefined) return;
    if (!CPU_STATE.blind_window)
        CPU_STATE.user_selection = some;
    GAME_STATE.setUserSelection(some);
    return true;
}

function markUserSelection(el) {
    el.querySelector('img').style.background = 'rgb(199, 80, 51)';
}

function selectBetterThan(option) {
    switch (option) {
        case PAPER:
            return SCISSORS;
            break;
        case SCISSORS:
            return STONE;
            break;
        case STONE:
            return PAPER;
            break;
    }
}

function animateCpuSelection(selection) {
    const cpuOptionStack = document.querySelector('#option-stack-cpu');
    const stackObject =
    {
        [PAPER]: cpuOptionStack.querySelector('#cpu-paper'),
        [SCISSORS]: cpuOptionStack.querySelector('#cpu-scissors'),
        [STONE]: cpuOptionStack.querySelector('#cpu-stone')
    }
    for (const key in stackObject) {
        stackObject[key].classList.add(selection == key ? 'is-selected' : 'is-not-selected');
    }
}

function dropCpuSelection() {
    const cpuOptionStack = document.querySelector('#option-stack-cpu');
    const stackObject =
    {
        [PAPER]: cpuOptionStack.querySelector('#cpu-paper'),
        [SCISSORS]: cpuOptionStack.querySelector('#cpu-scissors'),
        [STONE]: cpuOptionStack.querySelector('#cpu-stone')
    }
    for (const key in stackObject) {
        stackObject[key].classList.remove('is-selected');
        stackObject[key].classList.remove('is-not-selected');
    }
}

function cpuSelectOption() {
    let selection;
    if (CPU_STATE.user_selection !== undefined) {
        selection = selectBetterThan(CPU_STATE.user_selection);
        GAME_STATE.setCpuSelection(selection);
    } else {
        const stack = [SCISSORS, PAPER, STONE];
        selection = stack[Math.floor(Math.random() * 3)]
        GAME_STATE.setCpuSelection(selection);
    }
    animateCpuSelection(selection);
}

function dropAll() {
    dropCpuSelection();
    const userStack = [
        document.querySelector('#user-paper'),
        document.querySelector('#user-scissors'),
        document.querySelector('#user-stone')
    ];
    for (const some of userStack) {
        some.querySelector('img').style.background = '';
    }

    GAME_STATE.newRound();
    GAME_STATE.saveToStorage();
    CPU_STATE.dropAll();
}

function listButtonClicked(e) {
    const clearListButton = document.getElementById('clear-game-history');
    const button = e.currentTarget;
    const list = document.querySelector('.game-list');
    button.classList.toggle('game-button--close');
    list.classList.toggle('hide');
    clearListButton.classList.toggle('hide');

}

function clearGameList() {
    if(!confirm("Видалити історію ігор?")) return;
    GAME_STATE.rounds = [];
    localStorage.removeItem('games');
    const list = document.querySelectorAll('.game-list-row');
    list.forEach((v,i) => {
        i>0&&v.remove();
    })
}

function toggleHelpCenter() {
    const helpCenterWindow = document.querySelector('.help-window');
    helpCenterWindow.classList.toggle('hide');
    document.querySelector('.help-center-close-button').classList.toggle('hide');
    document.querySelector('.help-center-button').classList.toggle('hide');
}

document.addEventListener('DOMContentLoaded', function () {
    GAME_STATE.loadFromStorage();
    GAME_STATE.setStage(BEFORE_START_STAGE);

    const startButton = document.querySelector('#start-button');
    const counter = document.querySelector('#counter');
    const userPaper = document.querySelector('#user-paper');
    const userScissors = document.querySelector('#user-scissors');
    const userStone = document.querySelector('#user-stone')
    const cpuOptionStack = document.querySelector('#option-stack-cpu');
    const gameListOpenButton = document.querySelector('.game-button');
    const clearListButton = document.getElementById('clear-game-history');


    const startRound = () => {
        dropAll();
        GAME_STATE.setStage(PREPARE_STAGE);
        CPU_STATE.blind_window = false;
        startButton.classList.add('hide');
        counter.classList.remove('hide');
        counter.innerHTML = PREPARE_DELAY;
        let left = PREPARE_DELAY;
        let interval_time = PREPARE_DELAY / SELECTION_DELAY;
        let counterInterval = setInterval(() => {
            if (left == SELECTION_DELAY) {
                GAME_STATE.setStage(SELECTION_STAGE);
                // безпечний час на вибір почався
                counter.classList.add('load-animation');
                counter.style.setProperty('--delay', `${SELECTION_DELAY}s`);
                CPU_STATE.blind_window = true;
            }
            if (left == 0) {
                GAME_STATE.setStage(AFTER_ROUND_STAGE);
                // час на вибір закінчився
                clearInterval(counterInterval);
                counter.classList.remove('load-animation')
                cpuSelectOption();
                counter.innerHTML = '';
                GAME_STATE.setStage(BEFORE_START_STAGE);
                startButton.classList.remove('hide');
                counter.classList.add('hide');
                // if (GAME_STATE.cpu_selection && GAME_STATE.user_selection)
                    addGameToUIGameList({
                        cpu_selection: GAME_STATE.cpu_selection,
                        user_selection: GAME_STATE.user_selection
                    });
            } else {
                counter.innerHTML = left;
            }
            left = left - SELECTION_DELAY;
        }, SELECTION_DELAY * 1000);

        startRotateCpuOptions(cpuOptionStack);


    }


    startButton.addEventListener('click', startRound);
    userPaper.addEventListener('click', (e) => { userSelect(PAPER) && markUserSelection(e.currentTarget) })
    userStone.addEventListener('click', (e) => { userSelect(STONE) && markUserSelection(e.currentTarget) })
    userScissors.addEventListener('click', (e) => { userSelect(SCISSORS) && markUserSelection(e.currentTarget) })
    gameListOpenButton.addEventListener('click', listButtonClicked);
    clearListButton.addEventListener('click', clearGameList);
    document.querySelector('.help-center-close-button').addEventListener('click', toggleHelpCenter);
    document.querySelector('.help-center-button').addEventListener('click', toggleHelpCenter);
});

