// Matter.js モジュール
const { Engine, Render, Runner, Bodies, World, Events, Body, Composite } = Matter;

// ゲーム設定
const GAME_WIDTH = 500;
const GAME_HEIGHT = 700;
const WALL_THICKNESS = 20;
const DROP_LINE = 100;

// 果物の定義
const FRUITS = [
    { emoji: '🍒', radius: 20, score: 1, color: '#ff6b6b' },
    { emoji: '🍓', radius: 28, score: 3, color: '#ee5a6f' },
    { emoji: '🍇', radius: 36, score: 6, color: '#9b59b6' },
    { emoji: '🍊', radius: 44, score: 10, color: '#f39c12' },
    { emoji: '🍋', radius: 52, score: 15, color: '#f1c40f' },
    { emoji: '🍎', radius: 60, score: 21, color: '#e74c3c' },
    { emoji: '🍑', radius: 68, score: 28, color: '#ffb3ba' },
    { emoji: '🍍', radius: 76, score: 36, color: '#ffd93d' },
    { emoji: '🍈', radius: 84, score: 45, color: '#95e1d3' },
    { emoji: '🍉', radius: 92, score: 55, color: '#38ada9' }
];

// ゲーム状態
let game = {
    engine: null,
    render: null,
    runner: null,
    score: 0,
    nextFruitIndex: 0,
    currentFruit: null,
    canDrop: true,
    isGameOver: false,
    fruitsToMerge: []
};

// ゲーム初期化
function initGame() {
    // エンジン作成
    game.engine = Engine.create({
        gravity: { x: 0, y: 1 }
    });

    const canvas = document.getElementById('gameCanvas');

    // レンダラー作成
    game.render = Render.create({
        canvas: canvas,
        engine: game.engine,
        options: {
            width: GAME_WIDTH,
            height: GAME_HEIGHT,
            wireframes: false,
            background: '#fff9e6'
        }
    });

    // 壁と床を作成
    const ground = Bodies.rectangle(GAME_WIDTH / 2, GAME_HEIGHT - 10, GAME_WIDTH - WALL_THICKNESS * 2, 20, {
        isStatic: true,
        render: { fillStyle: '#764ba2' }
    });

    const leftWall = Bodies.rectangle(10, GAME_HEIGHT / 2, 20, GAME_HEIGHT, {
        isStatic: true,
        render: { fillStyle: '#764ba2' }
    });

    const rightWall = Bodies.rectangle(GAME_WIDTH - 10, GAME_HEIGHT / 2, 20, GAME_HEIGHT, {
        isStatic: true,
        render: { fillStyle: '#764ba2' }
    });

    const dropLine = Bodies.rectangle(GAME_WIDTH / 2, DROP_LINE, GAME_WIDTH - WALL_THICKNESS * 2, 2, {
        isStatic: true,
        isSensor: true,
        render: { fillStyle: '#ff6b6b', opacity: 0.3 }
    });

    World.add(game.engine.world, [ground, leftWall, rightWall, dropLine]);

    // ランナー作成
    game.runner = Runner.create();
    Runner.run(game.runner, game.engine);
    Render.run(game.render);

    // 衝突イベント
    Events.on(game.engine, 'collisionStart', handleCollision);

    // マウスイベント
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('click', handleClick);

    // ゲームリセット
    resetGame();
}

// ゲームリセット
function resetGame() {
    game.score = 0;
    game.isGameOver = false;
    game.canDrop = true;
    game.fruitsToMerge = [];

    // 既存の果物を削除
    const allBodies = Composite.allBodies(game.engine.world);
    allBodies.forEach(body => {
        if (body.fruitIndex !== undefined) {
            World.remove(game.engine.world, body);
        }
    });

    updateScore();
    hideGameOver();
    createNextFruit();
}

// 次の果物を生成
function createNextFruit() {
    // 最初の5種類からランダムに選択
    game.nextFruitIndex = Math.floor(Math.random() * Math.min(5, FRUITS.length));
    updateNextFruitDisplay();
}

// 次の果物表示を更新
function updateNextFruitDisplay() {
    document.getElementById('next-fruit').textContent = FRUITS[game.nextFruitIndex].emoji;
}

// マウス移動ハンドラ
function handleMouseMove(event) {
    if (game.isGameOver || !game.canDrop) return;

    const canvas = document.getElementById('gameCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;

    if (game.currentFruit) {
        const fruit = FRUITS[game.nextFruitIndex];
        const minX = WALL_THICKNESS + fruit.radius;
        const maxX = GAME_WIDTH - WALL_THICKNESS - fruit.radius;
        const constrainedX = Math.max(minX, Math.min(maxX, x));

        Body.setPosition(game.currentFruit, { x: constrainedX, y: 50 });
    }
}

// クリックハンドラ
function handleClick(event) {
    if (game.isGameOver || !game.canDrop) return;

    const canvas = document.getElementById('gameCanvas');
    const rect = canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;

    dropFruit(x);
}

// 果物をドロップ
function dropFruit(x) {
    const fruitIndex = game.nextFruitIndex;
    const fruit = FRUITS[fruitIndex];

    const minX = WALL_THICKNESS + fruit.radius;
    const maxX = GAME_WIDTH - WALL_THICKNESS - fruit.radius;
    const constrainedX = Math.max(minX, Math.min(maxX, x));

    if (game.currentFruit) {
        World.remove(game.engine.world, game.currentFruit);
    }

    const newFruit = createFruit(constrainedX, 50, fruitIndex);
    newFruit.isStatic = false;

    game.canDrop = false;
    game.currentFruit = null;

    // 次の果物を準備
    setTimeout(() => {
        createNextFruit();
        prepareNextFruit();
    }, 500);
}

// 次の果物を準備（プレビュー）
function prepareNextFruit() {
    if (game.isGameOver) return;

    const fruit = FRUITS[game.nextFruitIndex];
    game.currentFruit = createFruit(GAME_WIDTH / 2, 50, game.nextFruitIndex);
    game.currentFruit.isStatic = true;
    game.canDrop = true;
}

// 果物オブジェクトを作成
function createFruit(x, y, fruitIndex) {
    const fruit = FRUITS[fruitIndex];

    const body = Bodies.circle(x, y, fruit.radius, {
        restitution: 0.3,
        friction: 0.5,
        frictionAir: 0.01,
        render: {
            fillStyle: fruit.color,
            sprite: {
                texture: createFruitTexture(fruit.emoji, fruit.radius)
            }
        }
    });

    body.fruitIndex = fruitIndex;
    body.hasMerged = false;

    World.add(game.engine.world, body);
    return body;
}

// 果物のテクスチャを作成
function createFruitTexture(emoji, radius) {
    const canvas = document.createElement('canvas');
    const size = radius * 2;
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    // 背景円
    ctx.beginPath();
    ctx.arc(radius, radius, radius, 0, Math.PI * 2);
    ctx.fillStyle = FRUITS.find(f => f.emoji === emoji).color;
    ctx.fill();

    // 絵文字
    ctx.font = `${radius * 1.5}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(emoji, radius, radius);

    return canvas.toDataURL();
}

// 衝突処理
function handleCollision(event) {
    event.pairs.forEach(pair => {
        const { bodyA, bodyB } = pair;

        // 果物同士の衝突をチェック
        if (bodyA.fruitIndex !== undefined && bodyB.fruitIndex !== undefined) {
            // 同じ種類で、まだマージしていない場合
            if (bodyA.fruitIndex === bodyB.fruitIndex &&
                !bodyA.hasMerged &&
                !bodyB.hasMerged &&
                bodyA.fruitIndex < FRUITS.length - 1) {

                // マージフラグを設定
                bodyA.hasMerged = true;
                bodyB.hasMerged = true;

                // 少し遅延してマージ
                setTimeout(() => {
                    mergeFruits(bodyA, bodyB);
                }, 50);
            }
        }

        // ゲームオーバーチェック（果物がドロップラインの上に留まっている）
        if (!game.isGameOver && bodyA.fruitIndex !== undefined && bodyA.position.y < DROP_LINE) {
            checkGameOver(bodyA);
        }
        if (!game.isGameOver && bodyB.fruitIndex !== undefined && bodyB.position.y < DROP_LINE) {
            checkGameOver(bodyB);
        }
    });
}

// 果物をマージ
function mergeFruits(fruitA, fruitB) {
    // ワールドに存在するか確認
    const allBodies = Composite.allBodies(game.engine.world);
    if (!allBodies.includes(fruitA) || !allBodies.includes(fruitB)) {
        return;
    }

    const newFruitIndex = fruitA.fruitIndex + 1;

    // 中間位置を計算
    const x = (fruitA.position.x + fruitB.position.x) / 2;
    const y = (fruitA.position.y + fruitB.position.y) / 2;

    // 古い果物を削除
    World.remove(game.engine.world, fruitA);
    World.remove(game.engine.world, fruitB);

    // 新しい果物を作成
    if (newFruitIndex < FRUITS.length) {
        const newFruit = createFruit(x, y, newFruitIndex);
        newFruit.isStatic = false;

        // スコア加算
        game.score += FRUITS[newFruitIndex].score;
        updateScore();
    }
}

// ゲームオーバーチェック
function checkGameOver(fruit) {
    // 果物が静止していて、ドロップラインより上にある場合
    if (fruit.speed < 0.1 && fruit.position.y < DROP_LINE) {
        setTimeout(() => {
            if (fruit.position.y < DROP_LINE && fruit.speed < 0.1) {
                gameOver();
            }
        }, 2000);
    }
}

// ゲームオーバー
function gameOver() {
    if (game.isGameOver) return;

    game.isGameOver = true;
    game.canDrop = false;

    if (game.currentFruit) {
        World.remove(game.engine.world, game.currentFruit);
        game.currentFruit = null;
    }

    showGameOver();
}

// スコア更新
function updateScore() {
    document.getElementById('score').textContent = game.score;
}

// ゲームオーバー表示
function showGameOver() {
    document.getElementById('final-score').textContent = game.score;
    document.getElementById('game-over').classList.remove('hidden');
}

// ゲームオーバー非表示
function hideGameOver() {
    document.getElementById('game-over').classList.add('hidden');
}

// リスタートボタン
document.getElementById('restart-btn').addEventListener('click', resetGame);

// ゲーム開始
window.addEventListener('load', () => {
    initGame();
});
