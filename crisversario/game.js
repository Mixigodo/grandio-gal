// Configuración del juego
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const message = document.getElementById('message');
const tituloInicial = document.getElementById('tituloInicial');
canvas.width = 800;  // Canvas más pequeño para mejor visibilidad
canvas.height = 400;

// Variables del juego
const gravity = 0.5;
const playerSpeed = 5;
const jumpForce = -12;
let cameraOffset = 0;
let gameOver = false;
let levelComplete = false;
let showDialogue = true; // Controla si el diálogo está visible
let primeraVez = true;
let invencible = false;
let tiempoInvencibilidad = 0;
let bloqueado = true; // ← Controla si los inputs están bloqueados
const duracionInvencibilidad = 90; // 1.5 segundos (90 frames a 60fps)

// Jugador (ahora con emoji)
const player = {
    x: 50,
    y: 300,
    width: 40,
    height: 60,
    emoji: '🚶‍♀️', // Emoji del jugador
    velocityX: 0,
    velocityY: 0,
    isJumping: false,
    direction: 'right'
};

// Plataformas (más largas y con más variedad)
const platforms = [
    { x: 0, y: 350, width: 2000, height: 50, emoji: '🟫' }, // Suelo principal
    { x: 200, y: 250, width: 100, height: 20, emoji: '🟫' }, 
    { x: 400, y: 200, width: 100, height: 20, emoji: '🟫' }, 
    { x: 600, y: 150, width: 100, height: 20, emoji: '🟫' },
    { x: 900, y: 250, width: 100, height: 20, emoji: '🟫' },
    { x: 1200, y: 200, width: 100, height: 20, emoji: '🟫' },
    { x: 1500, y: 150, width: 100, height: 20, emoji: '🟫' }
];

// Enemigos (con emojis)
const enemies = [
    { x: 300, y: 310, width: 40, height: 40, emoji: '👾', speed: 2, direction: 1 },
    { x: 500, y: 160, width: 40, height: 40, emoji: '👾', speed: 2, direction: 1 },
    { x: 800, y: 310, width: 40, height: 40, emoji: '👾', speed: 2, direction: 1 },
    { x: 1100, y: 160, width: 40, height: 40, emoji: '👾', speed: 2, direction: 1 }
];

// Objetivo final (estrella)
const thirty = {
    x: 1530,
    y: 100,
    width: 40,
    height: 30,
    emoji: '3️⃣0️⃣', // Emoji combinado
    collected: false
};

// Controles
const keys = {
    right: false,
    left: false,
    up: false
};

// Eventos de teclado
document.addEventListener('keydown', (e) => {
    if (bloqueado) return; // ← Bloquea todos los inputs si está activo

    if (showDialogue) {
        // Oculta el diálogo al presionar cualquier tecla
        document.getElementById('dialogue').style.opacity = '0';
        showDialogue = false;
        return; // Evita que otras acciones se activen al ocultar el diálogo
    }

    if (gameOver || levelComplete) {
        if (e.key === 'Enter') {
            resetGame();
        }
        return;
    }
    
    if (e.key === 'ArrowRight') keys.right = true;
    if (e.key === 'ArrowLeft') keys.left = true;
    if (e.key === 'ArrowUp' && !player.isJumping) {
        keys.up = true;
        player.velocityY = jumpForce;
        player.isJumping = true;
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'ArrowRight') keys.right = false;
    if (e.key === 'ArrowLeft') keys.left = false;
    if (e.key === 'ArrowUp') keys.up = false;
});

// Función de colisión
function checkCollision(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// Función para dibujar con emojis
function drawEmoji(x, y, emoji, size = 20) {
    ctx.font = `${size}px Arial`;
    ctx.fillText(emoji, x, y + size);
}

// Función para dibujar al jugador
function drawPlayer() {
    ctx.save(); // Guardar el estado actual del contexto
    
    if (player.direction === 'right') {
        // Voltear horizontalmente (espejo)
        ctx.translate(player.x - cameraOffset + player.width, player.y);
        ctx.scale(-1, 1);
        drawEmoji(0, 0, player.emoji, 50);
    } else {
        // Dibujar normal (sin voltear)
        drawEmoji(player.x - cameraOffset, player.y, player.emoji, 50);
    }
    
    ctx.restore(); // Restaurar el estado del contexto
}

// Función para dibujar plataformas
function drawPlatforms() {
    platforms.forEach(platform => {
        // Solo dibujar plataformas que estén en la vista
        if (platform.x + platform.width > cameraOffset && platform.x < cameraOffset + canvas.width) {
            // Dibujar cada bloque de la plataforma (para mejor visualización con emojis)
            const blocks = Math.ceil(platform.width / 20);
            for (let i = 0; i < blocks; i++) {
                drawEmoji(platform.x + (i * 20) - cameraOffset, platform.y, platform.emoji);
            }
        }
    });
}

// Función para dibujar enemigos
function drawEnemies() {
    enemies.forEach(enemy => {
        if (enemy.x + enemy.width > cameraOffset && enemy.x < cameraOffset + canvas.width) {
            drawEmoji(enemy.x - cameraOffset, enemy.y, enemy.emoji, 40);
        }
    });
}

// Función para dibujar la estrella
function drawThirty() {
    if (!thirty.collected) {
        drawEmoji(thirty.x - cameraOffset + 5, thirty.y + 8, thirty.emoji, 28);
    }
}

// Actualizar posición del jugador
function updatePlayer() {
    if (gameOver || levelComplete) return;
    
    // Movimiento horizontal
    if (keys.right) {
        player.velocityX = playerSpeed;
        player.direction = 'right';
    } else if (keys.left) {
        player.velocityX = -playerSpeed;
        player.direction = 'left';
    } else {
        player.velocityX = 0;
    }
    
    // Aplicar gravedad
    player.velocityY += gravity;
    
    // Actualizar posición
    player.x += player.velocityX;
    player.y += player.velocityY;
    
    // Limitar al jugador dentro del canvas (horizontalmente con scroll)
    if (player.x < 0) player.x = 0;
    if (player.x > 2000 - player.width) player.x = 2000 - player.width;
    
    // Scroll de la cámara
    if (player.x - cameraOffset > canvas.width * 0.7) {
        cameraOffset = player.x - canvas.width * 0.7;
    }
    if (player.x - cameraOffset < canvas.width * 0.3) {
        cameraOffset = player.x - canvas.width * 0.3;
    }
    // Limitar la cámara para que no muestre áreas fuera del mundo
    if (cameraOffset < 0) cameraOffset = 0;
    if (cameraOffset > 2000 - canvas.width) cameraOffset = 2000 - canvas.width;
    
    // Detección de colisión con plataformas
    player.isJumping = true;
    platforms.forEach(platform => {
        if (checkCollision(player, {
            x: platform.x,
            y: platform.y - 1,
            width: platform.width,
            height: platform.height + 1
        }) && player.velocityY > 0) {
            player.y = platform.y - player.height;
            player.velocityY = 0;
            player.isJumping = false;
        }
    });
    
    // Colisión con enemigos
    enemies.forEach(enemy => {
        if (checkCollision(player, enemy) && !invencible) { // ← Añade esta condición
            gameOver = true;
            message.innerHTML = "GAME OVER<br><span class='subtext'>(Presiona ENTER para reiniciar)</span>";
            message.style.opacity = 1;
        }
    });
    
    // Colisión con la estrella
    if (!gameOver && !thirty.collected && checkCollision(player, thirty)) {
        thirty.collected = true;
        levelComplete = true;
        gameOver = false;
        message.innerHTML = "FELICES 3️⃣0️⃣ ANOS, CRIS! 🎉";
        message.style.opacity = 1;
    }
    
    // Si el jugador cae por debajo de la pantalla
    if (player.y > canvas.height) {
        gameOver = true;
        message.innerHTML = "GAME OVER<br><span class='subtext'>(Presiona ENTER para reiniciar)</span>";
        message.style.opacity = 1;
    }
}

// Actualizar enemigos
function updateEnemies() {
    if (gameOver || levelComplete) return;
    
    enemies.forEach(enemy => {
        enemy.x += enemy.speed * enemy.direction;
        
        // Cambiar dirección si choca con el borde de la plataforma
        let onPlatform = false;
        platforms.forEach(platform => {
            if (enemy.x + enemy.width > platform.x && 
                enemy.x < platform.x + platform.width &&
                enemy.y + enemy.height >= platform.y - 1 && 
                enemy.y + enemy.height <= platform.y + 10) {
                onPlatform = true;
                
                if (enemy.x <= platform.x || enemy.x + enemy.width >= platform.x + platform.width) {
                    enemy.direction *= -1;
                }
            }
        });
        
        if (!onPlatform) {
            enemy.direction *= -1;
        }
    });
}

// Reiniciar el juego
function resetGame() {
    player.x = 50;
    player.y = 300;
    player.velocityX = 0;
    player.velocityY = 0;
    player.isJumping = false;
    cameraOffset = 0;
    gameOver = false;
    levelComplete = false;
    thirty.collected = false;
    message.style.opacity = 0;
    keys.right = false;
    keys.left = false;
    keys.up = false;
    showDialogue = true;
    invencible = true;
    tiempoInvencibilidad = duracionInvencibilidad;

    const dialogue = document.getElementById('dialogue');
    dialogue.style.left = `${player.x + player.width/2}px`;
    dialogue.style.bottom = `${canvas.height - player.y + 10}px`;

    if (primeraVez) {
        // Primera ejecución
        bloqueado = true; // ← Bloquea controles
        tituloInicial.style.opacity = '1';
        dialogue.style.opacity = '0';
        
        setTimeout(() => {
            tituloInicial.style.opacity = '0';
            setTimeout(() => {
                dialogue.style.opacity = '1';
                primeraVez = false;
                bloqueado = false; // ← Desbloquea controles
            }, 500);
        }, 2000);
    } else {
        // Reinicios
        bloqueado = false; // ← En reinicios, controles libres
        tituloInicial.style.opacity = '0';
        dialogue.style.opacity = '1';
    }
}
// Bucle principal del juego
function gameLoop() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    updateInvencibilidad();
    updatePlayer();
    updateEnemies();
    drawPlatforms();
    drawEnemies();
    drawThirty();
    drawPlayer();
    
    if (showDialogue) {
        const dialogue = document.getElementById('dialogue');
        const playerScreenX = player.x - cameraOffset;
        dialogue.style.left = `${playerScreenX + player.width/2}px`;
        dialogue.style.bottom = `${canvas.height - player.y + 10}px`;
    }
    
    requestAnimationFrame(gameLoop);
}

// Provoca invencibilidad
function updateInvencibilidad() {
    if (invencible) {
        tiempoInvencibilidad--;
        if (tiempoInvencibilidad <= 0) {
            invencible = false;
        }
        
        // Efecto visual de parpadeo (opcional)
        if (Math.floor(tiempoInvencibilidad / 10) % 2 === 0) {
            player.emoji = '🚶‍♀️'; // Normal
        } else {
            player.emoji = ''; // Efecto invencible
        }
    } else {
        player.emoji = '🚶‍♀️'; // Volver a normal
    }
}

// Iniciar el juego
resetGame();
gameLoop();
